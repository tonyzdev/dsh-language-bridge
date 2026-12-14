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
  failures = 0,
  retryDelays,
  onTranslationFailure,
  workingLanguagePrompt,
} = {}) {
  const routes = new Map()
  const registrations = []
  const handlers = new Map()
  const sections = []
  const calls = []
  const followups = []
  const registry = new Map([['session-1', {
    id: 'session-1',
    options: { model: 'claude' },
    followup(message) { followups.push(message) },
  }]])
  const ctx = {
    logger: { warn() {} },
    on(event, handler) {
      handlers.set(event, handler)
    },
    get(name) {
      return name === 'agents' ? { get: (id) => registry.get(id) } : undefined
    },
    systemPrompt: { section(options) { sections.push(options) } },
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
            if (failures > 0) {
              failures -= 1
              throw new Error('translator unavailable')
            }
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
    ...(retryDelays === undefined ? {} : { retryDelays }),
    ...(onTranslationFailure === undefined ? {} : { onTranslationFailure }),
    ...(workingLanguagePrompt === undefined ? {} : { workingLanguagePrompt }),
  })
  return {
    calls,
    followups,
    sections,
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
      '/api/language-bridge/hold',
      '/api/language-bridge/hold/release',
      '/api/language-bridge/hold/resend',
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

test('fallback mode, the default, sends the original and warns instead of holding', async () => {
  const app = host({ retryDelays: [], failures: 1 })
  try {
    const result = await app.preStep(decision)
    assert.equal(result.kind, 'enter')
    assert.equal(result.messages[0].content[0].text, '你好')
    assert.deepEqual(result.messages[0].source.languageBridge.warnings, [{ index: 0, code: 'translation-failed' }])
    assert.equal(app.calls.length, 1)
    assert.deepEqual(await (await app.get('/api/language-bridge/hold?sessionId=session-1')).json(), { hold: null })
  } finally {
    app.cleanup()
  }
})

test('translation retries with the configured growing waits before giving up', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [0, 0], failures: 2, streamText: 'hello' })
  try {
    const result = await app.preStep(decision)
    assert.equal(result.kind, 'enter')
    assert.equal(result.messages[0].content[0].text, 'hello')
    assert.equal(app.calls.length, 3)
  } finally {
    app.cleanup()
  }
})

test('hold mode rejects the step and parks the message for a retry', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [], failures: 1 })
  try {
    assert.deepEqual(await app.preStep(decision), { kind: 'reject' })
    assert.equal(app.calls.length, 1)

    const view = await (await app.get('/api/language-bridge/hold?sessionId=session-1')).json()
    assert.equal(view.hold.text, '你好')
    assert.equal(view.hold.targetLanguage, 'en')
    assert.equal(view.hold.error.code, 'translation-failed')
    assert.equal(view.hold.error.message, 'translator unavailable')
  } finally {
    app.cleanup()
  }
})

test('a retry translates again and requeues the original message', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [], failures: 1, streamText: 'hello' })
  try {
    assert.deepEqual(await app.preStep(decision), { kind: 'reject' })
    const response = await app.request('/api/language-bridge/hold/resend', { sessionId: 'session-1' })
    assert.equal(response.status, 202)
    assert.deepEqual(await response.json(), { accepted: true })
    assert.equal(app.followups.length, 1)

    const [message] = app.followups
    assert.equal(message.source.kind, 'user')
    assert.equal(message.content[0].text, '你好')
    assert.notEqual(message.id, decision.messages[0].id)
    assert.equal(app.calls.length, 2)
    assert.deepEqual(await (await app.get('/api/language-bridge/hold?sessionId=session-1')).json(), { hold: null })

    // The requeued message goes through the normal step path; the warmed cache
    // serves the retried fragment without paying twice.
    const result = await app.preStep({ kind: 'enter', messages: app.followups })
    assert.equal(result.kind, 'enter')
    assert.equal(result.messages[0].content[0].text, 'hello')
    assert.deepEqual(result.messages[0].source.languageBridge.originals, [{ index: 0, text: '你好' }])
    assert.equal(app.calls.length, 2)
  } finally {
    app.cleanup()
  }
})

test('a retry that fails again keeps the hold and reports the failure', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [], failures: 2 })
  try {
    assert.deepEqual(await app.preStep(decision), { kind: 'reject' })
    const response = await app.request('/api/language-bridge/hold/resend', { sessionId: 'session-1' })
    assert.equal(response.status, 502)
    const body = await response.json()
    assert.equal(body.hold.text, '你好')
    assert.equal(body.hold.error.code, 'translation-failed')
    assert.equal(app.followups.length, 0)
    assert.equal(app.calls.length, 2)
  } finally {
    app.cleanup()
  }
})

test('the user can choose to send the original instead of retrying', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [], failures: 1 })
  try {
    assert.deepEqual(await app.preStep(decision), { kind: 'reject' })
    const response = await app.request('/api/language-bridge/hold/resend', { sessionId: 'session-1', sendOriginal: true })
    assert.equal(response.status, 202)
    assert.deepEqual(await response.json(), { accepted: true, untranslated: true })
    assert.equal(app.followups.length, 1)

    const result = await app.preStep({ kind: 'enter', messages: app.followups })
    assert.equal(result.kind, 'enter')
    assert.equal(result.messages[0].content[0].text, '你好')
    assert.deepEqual(result.messages[0].source.languageBridge.warnings, [{ index: 0, code: 'translation-skipped' }])
    assert.equal(app.calls.length, 1)
  } finally {
    app.cleanup()
  }
})

test('releasing a hold drops it and invalid requests are refused', async () => {
  const app = host({ onTranslationFailure: 'hold', retryDelays: [], failures: 1 })
  try {
    assert.equal((await app.get('/api/language-bridge/hold')).status, 400)
    assert.equal((await app.request('/api/language-bridge/hold/resend', { sessionId: 'session-1' })).status, 409)
    assert.equal((await app.request('/api/language-bridge/hold/release', { sessionId: 'session-1' })).status, 200)

    assert.deepEqual(await app.preStep(decision), { kind: 'reject' })
    const released = await app.request('/api/language-bridge/hold/release', { sessionId: 'session-1' })
    assert.equal(released.status, 200)
    assert.deepEqual(await released.json(), { released: true })
    assert.deepEqual(await (await app.get('/api/language-bridge/hold?sessionId=session-1')).json(), { hold: null })
    assert.equal((await app.request('/api/language-bridge/hold/resend', { sessionId: 'session-1' })).status, 409)
  } finally {
    app.cleanup()
  }
})

test('saves the failure mode and rejects unknown values', async () => {
  const app = host()
  try {
    const initial = await (await app.get('/api/language-bridge/settings')).json()
    assert.equal(initial.onTranslationFailure, 'fallback')

    const invalid = await app.request('/api/language-bridge/settings', {
      onTranslationFailure: 'never',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(invalid.status, 422)
    assert.deepEqual((await invalid.json()).errors, [{ index: -1, field: 'onTranslationFailure', code: 'invalid-failure-mode' }])

    const saved = await app.request('/api/language-bridge/settings', {
      onTranslationFailure: 'hold',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).onTranslationFailure, 'hold')
    assert.equal((await (await app.get('/api/language-bridge/settings')).json()).onTranslationFailure, 'hold')
  } finally {
    app.cleanup()
  }
})

test('the working-language prompt is off by default and follows the setting', async () => {
  const app = host()
  try {
    const section = app.sections.find((entry) => entry.name === 'language-bridge:working-language')
    const promptFor = (model = 'claude') => section.text({ modelSelection: { model }, agent: { id: 'session-1' } })
    assert.equal(promptFor(), '')

    const saved = await app.request('/api/language-bridge/settings', {
      workingLanguagePrompt: true,
      userLanguage: 'auto',
      rules: [{ match: 'claude', language: 'en' }],
    })
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).workingLanguagePrompt, true)
    assert.match(promptFor(), /Working language: reason and reply in English \(en\)/)
    assert.equal(promptFor('qwen-max'), '')
  } finally {
    app.cleanup()
  }
})

test('manual mode forces the reply language only while the input switch is on', async () => {
  const app = host({ mode: 'manual', workingLanguagePrompt: true })
  try {
    const section = app.sections.find((entry) => entry.name === 'language-bridge:working-language')
    const promptFor = () => section.text({ modelSelection: { model: 'claude' }, agent: { id: 'session-1' } })
    assert.equal(promptFor(), '')
    await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: true })
    assert.match(promptFor(), /Working language/)
    await app.request('/api/language-bridge/input-intent', { sessionId: 'session-1', translate: false })
    assert.equal(promptFor(), '')
  } finally {
    app.cleanup()
  }
})

test('saves the working-language prompt flag and rejects non-booleans', async () => {
  const app = host()
  try {
    const initial = await (await app.get('/api/language-bridge/settings')).json()
    assert.equal(initial.workingLanguagePrompt, false)

    const invalid = await app.request('/api/language-bridge/settings', {
      workingLanguagePrompt: 'yes',
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(invalid.status, 422)
    assert.deepEqual((await invalid.json()).errors, [{ index: -1, field: 'workingLanguagePrompt', code: 'invalid-prompt-mode' }])

    const saved = await app.request('/api/language-bridge/settings', {
      workingLanguagePrompt: true,
      userLanguage: 'auto',
      rules: [],
    })
    assert.equal(saved.status, 200)
    assert.equal((await saved.json()).workingLanguagePrompt, true)
  } finally {
    app.cleanup()
  }
})
