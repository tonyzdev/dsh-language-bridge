import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { apply } from '../index.js'

function host({
  models = [
    { provider: 'kxy', id: 'translator', name: 'Translator' },
    { provider: 'kxy', id: 'painter', name: 'Painter', inputModalities: ['image'] },
  ],
  streamText = '你好',
  mode = 'auto',
} = {}) {
  const routes = new Map()
  const registrations = []
  const handlers = new Map()
  const calls = []
  const ctx = {
    logger: { warn() {} },
    on(event, handler) {
      handlers.set(event, handler)
    },
    get() { return undefined },
    systemPrompt: { section() {} },
    translator: {
      maxTextChars: 4000,
      availableProviders: async () => [],
      resolve: (request) => request,
      translate: async () => {
        throw new Error('automatic DeepSeek route must not be used')
      },
    },
    llm: {
      listProviders: () => [{ id: 'kxy', name: 'KXY' }],
      listModels: async () => models,
      prepareCall: async (config, _signal, configure) => {
        calls.push(config)
        const controls = { ...config, maxTokens: 8192 }
        const resolved = configure === undefined
          ? controls
          : { ...controls, ...configure(controls, { reasoning: { efforts: [{ id: 'off', name: 'Off' }] } }) }
        return {
          config: resolved,
          stream: async function* () {
            yield { type: 'text-delta', index: 0, text: streamText }
            yield { type: 'finish', reason: { kind: 'stop' } }
          },
        }
      },
    },
    connection: {
      fetch: {
        register(route) {
          routes.set(route.path, route.fetch)
          registrations.push(route)
        },
      },
    },
  }
  const dir = mkdtempSync(join(tmpdir(), 'language-bridge-'))
  apply(ctx, {
    stateFile: join(dir, 'settings.json'),
    userLanguage: 'zh-CN',
    rules: [{ match: 'claude', language: 'en' }],
    translationModel: { provider: 'kxy', model: 'translator' },
    mode,
  })
  return {
    calls,
    dir,
    registrations,
    request: (path, body) => routes.get(path)(new Request(`http://local${path}`, {
      method: 'POST',
      body: JSON.stringify(body),
    })),
    get: (path) => routes.get(path.split('?', 1)[0])(new Request(`http://local${path}`)),
    preStep: (decision, model = 'claude') => handlers.get('agent/pre-step')({
      agent: { id: 'session-1' },
      signal: new AbortController().signal,
      modelSelection: { model },
    }, async () => decision),
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  }
}

test('lists text models and translates through the selected model', async () => {
  const app = host()
  try {
    const models = await (await app.get('/api/language-bridge/models')).json()
    assert.deepEqual(models.models, [{ provider: 'kxy', providerName: 'KXY', model: 'translator', name: 'Translator' }])

    const response = await app.request('/api/language-bridge/translate', {
      sessionId: 'session-1',
      text: 'hello world',
      models: ['claude'],
    })
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { text: '你好' })
    assert.deepEqual(app.calls, [{ provider: 'kxy', model: 'translator' }])
  } finally {
    app.cleanup()
  }
})

test('saves only a model that is in the live catalog', async () => {
  const app = host()
  try {
    const invalid = await app.request('/api/language-bridge/settings', {
      userLanguage: 'auto',
      rules: [],
      translationModel: { provider: 'kxy', model: 'missing' },
    })
    assert.equal(invalid.status, 422)
    assert.deepEqual((await invalid.json()).errors, [{ index: -1, field: 'translationModel', code: 'model-unavailable' }])

    const saved = await app.request('/api/language-bridge/settings', {
      userLanguage: 'auto',
      rules: [],
      translationModel: { provider: 'kxy', model: 'translator' },
    })
    assert.equal(saved.status, 200)
    assert.deepEqual((await saved.json()).translationModel, { provider: 'kxy', model: 'translator' })

    const automatic = await app.request('/api/language-bridge/settings', {
      userLanguage: 'auto',
      rules: [],
      translationModel: null,
    })
    assert.equal(automatic.status, 200)
    assert.equal((await automatic.json()).translationModel, null)
  } finally {
    app.cleanup()
  }
})

const decision = {
  kind: 'enter',
  messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '你好' }] }],
}

test('automatic mode translates input without an input switch', async () => {
  const app = host({ mode: 'auto', streamText: 'hello' })
  try {
    const result = await app.preStep(decision)
    assert.notEqual(result, decision)
    assert.equal(result.messages[0].content[0].text, 'hello')
    assert.equal(app.calls.length, 1)
  } finally {
    app.cleanup()
  }
})

test('manual mode translates input only while the persistent session switch is on', async () => {
  const app = host({ mode: 'manual', streamText: 'hello' })
  try {
    assert.equal(await app.preStep(decision), decision)
    assert.equal(app.calls.length, 0)

    const enabled = await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: true })
    assert.deepEqual(await enabled.json(), { translate: true })
    assert.deepEqual(await (await app.get('/api/language-bridge/input-intent?sessionId=session-1')).json(), { translate: true })

    const first = await app.preStep(decision)
    assert.equal(first.messages[0].content[0].text, 'hello')
    assert.equal(app.calls.length, 1)

    // Persistent: the switch is still on for the next prompt; the Host cache
    // serves the identical fragment without a second model call.
    const second = await app.preStep(decision)
    assert.equal(second.messages[0].content[0].text, 'hello')
    assert.equal(app.calls.length, 1)

    await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: false })
    assert.equal(await app.preStep(decision), decision)
    assert.equal(app.calls.length, 1)
  } finally {
    app.cleanup()
  }
})

test('manual mode ignores tool continuations and validates switch requests', async () => {
  const app = host({ mode: 'manual', streamText: 'hello' })
  try {
    await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: true })
    const continuation = {
      kind: 'enter',
      messages: [{ role: 'tool', source: { kind: 'tool', callId: 'call-1' }, content: [{ type: 'text', text: 'ok' }] }],
    }
    assert.equal(await app.preStep(continuation), continuation)
    assert.equal(app.calls.length, 0)

    const invalid = await app.request('/api/language-bridge/input-intent', { sessionId: '', translate: 'yes' })
    assert.equal(invalid.status, 400)
  } finally {
    app.cleanup()
  }
})

test('saves the translation mode and clears manual switches when returning to automatic', async () => {
  const app = host({ mode: 'auto' })
  try {
    const initial = await (await app.get('/api/language-bridge/settings')).json()
    assert.equal(initial.mode, 'auto')
    assert.equal(initial.translateInput, true)
    assert.equal(initial.translateOutput, true)

    await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: true })
    const invalid = await app.request('/api/language-bridge/settings', {
      mode: 'sometimes',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(invalid.status, 422)
    assert.deepEqual((await invalid.json()).errors, [{ index: -1, field: 'mode', code: 'invalid-mode' }])

    const saved = await app.request('/api/language-bridge/settings', {
      mode: 'manual',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).mode, 'manual')

    const automatic = await app.request('/api/language-bridge/settings', {
      mode: 'auto',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(automatic.status, 200)
    assert.equal((await automatic.json()).mode, 'auto')
    assert.deepEqual(await (await app.get('/api/language-bridge/input-intent?sessionId=session-1')).json(), { translate: false })
  } finally {
    app.cleanup()
  }
})

test('every exact Fetch route declares a buffered body', () => {
  const app = host()
  try {
    assert.deepEqual(app.registrations.map((route) => route.path).sort(), [
      '/api/language-bridge/input-intent',
      '/api/language-bridge/locale',
      '/api/language-bridge/models',
      '/api/language-bridge/settings',
      '/api/language-bridge/translate',
    ])
    for (const route of app.registrations) assert.equal(route.requestBody, 'buffered', route.path)
  } finally {
    app.cleanup()
  }
})
