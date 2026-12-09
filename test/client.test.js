import assert from 'node:assert/strict'
import { test } from 'node:test'

test('the client half registers its settings page, composer switch and hold banner', async () => {
  const registrations = []
  const locales = []
  let loaded
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    fetch: globalThis.fetch,
  }
  globalThis.window = {
    __ModuleLoader__: {
      load(registration) {
        loaded = registration
      },
    },
  }
  globalThis.document = {
    baseURI: 'http://localhost/',
    visibilityState: 'visible',
    addEventListener() {},
    removeEventListener() {},
  }
  globalThis.fetch = async (input) => {
    const path = String(input)
    const value = path.endsWith('/settings')
      ? { rules: [], userLanguage: 'auto', resolvedUserLanguage: 'en', translationModel: null, mode: 'auto', onTranslationFailure: 'fallback', workingLanguagePrompt: false }
      : { models: [] }
    return { ok: true, json: async () => value }
  }
  try {
    await import('../client.js')
    assert.equal(loaded.id, 'dsh-language-bridge')
    const React = {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useState: (initial) => [typeof initial === 'function' ? initial() : initial, () => {}],
      useEffect: () => {},
      useSyncExternalStore: (_subscribe, snapshot) => snapshot(),
      useMemo: (factory) => factory(),
      useRef: (value) => ({ current: value }),
    }
    const plugin = loaded.factory((specifier) => {
      assert.equal(specifier, 'react')
      return React
    })
    const ctx = {
      effect: (callback) => {
        const dispose = callback()
        return () => dispose?.()
      },
      locale: {
        register: (namespace, locale, messages) => {
          locales.push({ namespace, locale, messages });
          return () => {};
        },
        subscribe: () => () => {},
        getSnapshot: () => ({ active: 'en' }),
        bind: () => (key) => key,
      },
      slots: {
        inject: (_name, callback) => callback(),
        register: (options, component) => {
          registrations.push({ ...options, component })
          return () => {}
        },
      },
    }
    plugin.apply(ctx)
    assert.ok(registrations.some((entry) => entry.name === 'plugins.bundle.config' && entry.key === 'dsh-language-bridge'))
    assert.ok(registrations.some((entry) => entry.name === 'conversation.input.left' && entry.id === 'language-bridge-input'))
    const banner = registrations.find((entry) => entry.name === 'conversation.input.dock')
    assert.equal(banner?.id, 'language-bridge-hold')
    // Without a held message the banner renders nothing; this exercises the hook
    // order and the first fetch without a DOM.
    assert.equal(banner.component({ sessionId: 'session-1', t: (key) => key }), null)
    for (const locale of ['en', 'zh']) {
      const messages = locales.find((entry) => entry.locale === locale)?.messages ?? {};
      for (const key of ['holdFailed', 'holdRetry', 'holdRetrying', 'holdRetryFailed', 'holdSendOriginal', 'holdEdit']) {
        assert.equal(typeof messages[key], 'string', `${locale} ${key}`)
      }
      for (const key of ['settings.failure', 'settings.failureFallback', 'settings.failureHold', 'settings.failureHint',
        'settings.workingPrompt', 'settings.workingPromptHint']) {
        assert.equal(typeof messages[key], 'string', `${locale} ${key}`)
      }
    }
    // Let the initial settings fetch and the locale report settle before the
    // fake document and fetch are removed.
    await new Promise((resolve) => setImmediate(resolve))
  } finally {
    globalThis.window = previous.window
    globalThis.document = previous.document
    globalThis.fetch = previous.fetch
  }
})
