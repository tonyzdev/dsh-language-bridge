/**
 * Host half of the language bridge.
 *
 * - `agent/pre-step`: in automatic mode, when the step's model matches a rule,
 *   user-authored text is translated into that model's working language before it
 *   enters the step. Manual mode does this only while the Session's composer switch
 *   is on, so the durable `user/message` and the model input stay in that language.
 *   Transient failures are retried with growing waits; `onTranslationFailure` then
 *   decides whether the step enters with the original text and a warning (`fallback`)
 *   or is rejected while the message waits in `holds` for a composer retry (`hold`).
 * - system prompt section: asks bridged models to reason and reply in their working language.
 * - `POST /api/language-bridge/translate`: the browser half asks for the translation of one
 *   completed Turn into the user's language. The automatic route uses DeepSeek Flash through
 *   the translator service; a selected model uses `ctx.llm` directly.
 * - `/api/language-bridge/settings`, `/models`, `/input-intent`, `/hold*` and `/locale`: the
 *   GUI settings page, selectable translation models, the manual-mode input switch, held
 *   prompts and their retry/release, and the UI locale that `auto` follows. Saved settings
 *   apply from the next step, without a restart.
 */
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { needsTranslation } from './detect.js'
import { translateProtected } from './protect.js'
import {
  compileRules, effectiveUserLanguage, fromUiLocale, modelLanguage, normalizeFailureMode, normalizeMode,
  normalizeTranslationModel, normalizeWorkingLanguagePrompt, resolveSettings, sameLanguage, validateRules,
  validateUserLanguage, workingLanguageRule,
} from './rules.js'
import { translationCacheKey, translationPrompt } from './translate.js'

export const inject = ['translator', 'llm', 'connection', 'systemPrompt']

const API = '/api/language-bridge'
const PROVIDER_PREFERENCE = ['deepseek-official', 'deepseek-account']
const PROVIDER_TTL_MS = 60_000
const MODEL_TTL_MS = 60_000
const TRANSLATION_MAX_TOKENS = 8192
const TRANSLATION_TIMEOUT_MS = 60_000
const TRANSLATION_CACHE_LIMIT = 256
// One input translation retries transient failures before the plugin reports
// them. Delays grow so a rate limit or a cold route has time to recover.
const TRANSLATION_RETRY_DELAYS_MS = [500, 1_500, 4_000]
// Before the Harness's environment-bearing prompt suffix (10000), so it stays in the reusable prefix.
const PROMPT_ORDER = 9900

const defaultStateFile = () => join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'storages', 'language-bridge.json')

export function apply(ctx, config = {}) {
  const options = {
    provider: config.provider ?? 'auto',
    translateInput: config.translateInput !== false,
    translateOutput: config.translateOutput !== false,
    stateFile: typeof config.stateFile === 'string' && config.stateFile !== '' ? config.stateFile : defaultStateFile(),
    retryDelays: Array.isArray(config.retryDelays) && config.retryDelays.every((ms) => typeof ms === 'number' && ms >= 0)
      ? config.retryDelays.slice(0, 5)
      : TRANSLATION_RETRY_DELAYS_MS,
  }
  const logger = ctx.logger ?? console

  function readSaved() {
    try {
      return JSON.parse(readFileSync(options.stateFile, 'utf8'))
    } catch (error) {
      if (error?.code !== 'ENOENT') logger.warn?.(`language-bridge: ignoring unreadable settings: ${error?.message ?? error}`)
      return {}
    }
  }

  let saved = readSaved()
  let settings = resolveSettings(config, saved)
  let compiled = compileRules(settings.rules)
  for (const issue of settings.issues) logger.warn?.(`language-bridge: dropped rule ${issue.index}: ${issue.code} (${issue.field})`)

  function persist(patch) {
    const next = { ...saved, ...patch, version: 1 }
    mkdirSync(dirname(options.stateFile), { recursive: true })
    const temporary = `${options.stateFile}.${process.pid}.tmp`
    writeFileSync(temporary, `${JSON.stringify(next, null, 2)}\n`, { mode: 0o600 })
    renameSync(temporary, options.stateFile)
    saved = next
    settings = resolveSettings(config, saved)
    compiled = compileRules(settings.rules)
  }

  const userLanguage = () => effectiveUserLanguage(settings.userLanguage, settings.uiLocale)

  /** Resolve after `ms`, or reject with the signal's reason as soon as it aborts. */
  function delay(ms, signal) {
    return new Promise((resolve, reject) => {
      const aborted = () => signal?.reason ?? new DOMException('Aborted', 'AbortError')
      if (signal?.aborted) {
        reject(aborted())
        return
      }
      const onAbort = () => {
        clearTimeout(timer)
        reject(aborted())
      }
      const timer = setTimeout(() => {
        signal?.removeEventListener?.('abort', onAbort)
        resolve()
      }, ms)
      signal?.addEventListener?.('abort', onAbort, { once: true })
    })
  }

  /** One translation attempt per element of `options.retryDelays`, then the last error. */
  async function withRetry(operation, signal) {
    for (let attempt = 0; ; attempt += 1) {
      try {
        return await operation()
      } catch (error) {
        const wait = options.retryDelays[attempt]
        if (signal?.aborted || wait === undefined) throw error
        logger.warn?.(`language-bridge: translation attempt ${attempt + 1} failed, retrying in ${wait}ms: ${error?.message ?? error}`)
        await delay(wait, signal)
      }
    }
  }

  // Selected-model translations are cached in Host memory. The translator keeps
  // its DeepSeek results in the Session, but an arbitrary route has no such
  // durable cache; this still avoids paying twice while the Host runs.
  const translationCache = new Map()
  function cachedTranslation(key) {
    const value = translationCache.get(key)
    if (value === undefined) return undefined
    translationCache.delete(key)
    translationCache.set(key, value)
    return value
  }
  function rememberTranslation(key, value) {
    translationCache.delete(key)
    translationCache.set(key, value)
    while (translationCache.size > TRANSLATION_CACHE_LIMIT) {
      const oldest = translationCache.keys().next().value
      if (oldest === undefined) break
      translationCache.delete(oldest)
    }
  }

  let modelCatalog
  /** Text models this Host can route to; adapter discovery failures only drop that provider. */
  async function listTranslationModels() {
    if (modelCatalog !== undefined && Date.now() - modelCatalog.at < MODEL_TTL_MS) return modelCatalog.models
    const providers = ctx.llm.listProviders()
    const catalogs = await Promise.all(providers.map(async (provider) => {
      try {
        return { provider, models: await ctx.llm.listModels(provider.id) }
      } catch (error) {
        logger.warn?.(`language-bridge: could not list models for ${provider.id}: ${error?.message ?? error}`)
        return { provider, models: [] }
      }
    }))
    const models = []
    for (const { provider, models: available } of catalogs) {
      for (const model of available) {
        if (Array.isArray(model.inputModalities) && !model.inputModalities.includes('text')) continue
        models.push({
          provider: provider.id,
          providerName: provider.name,
          model: model.id,
          name: model.name,
        })
      }
    }
    modelCatalog = { at: Date.now(), models }
    return models
  }

  function sameModel(left, right) {
    return left.provider === right.provider && left.model === right.model
  }

  /** Working language when this model is bridged; a no-op pair is not bridged and costs nothing. */
  function bridgeLanguage(model) {
    const language = modelLanguage(compiled, model)
    if (language === undefined) return undefined
    const user = userLanguage()
    return user !== undefined && sameLanguage(user, language) ? undefined : language
  }

  // Latest provider/model per Session from durable selection and request events.
  const routes = new Map()
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'model/selection' && event.type !== 'request/context') return
    const model = event.data?.model
    if (typeof model === 'string') routes.set(session.id, { provider: event.data.provider, model })
  })
  // Persistent manual-mode input switch, one per live Session. It is runtime
  // state, not a durable setting: the composer switch is the only writer.
  const inputIntents = new Map()
  const inputIntentOf = (sessionId) => inputIntents.get(sessionId) === true
  function setInputIntent(sessionId, translate) {
    if (translate) inputIntents.set(sessionId, true)
    else inputIntents.delete(sessionId)
    return translate
  }
  // In hold mode a failed prompt translation parks the message here until the
  // user retries from the composer. Host memory only: nothing was sent, so a
  // restart can drop it without losing server state.
  const holds = new Map()
  // One-shot permission to send the next user message untranslated.
  const skipOnce = new Set()
  ctx.on('session/disposed', (session) => {
    routes.delete(session.id)
    inputIntents.delete(session.id)
    holds.delete(session.id)
    skipOnce.delete(session.id)
  })

  function routeOfAgent(agent) {
    return routes.get(agent.id) ?? agent.session?.requestContext?.() ?? agent.options
  }

  // Newer Harness builds pass the step's model selection; 0.2.1 passes only the agent.
  ctx.systemPrompt.section({
    name: 'language-bridge:working-language',
    order: PROMPT_ORDER,
    interpolate: false,
    text: (context) => {
      // Off by default: a model already answers in the language it was asked in, and
      // this rule overrides that even on steps whose input was never translated.
      if (!settings.workingLanguagePrompt) return ''
      const model = context.modelSelection?.model ?? (context.agent === undefined ? undefined : routeOfAgent(context.agent)?.model)
      const language = bridgeLanguage(model)
      if (language === undefined) return ''
      // A manual-mode session whose composer switch is off is not bridged at all, so
      // it must not have its reply language forced either.
      if (settings.mode === 'manual' && context.agent !== undefined && !inputIntentOf(context.agent.id)) return ''
      return workingLanguageRule(language)
    },
  })

  let providerChoice
  async function pickProvider(signal) {
    if (options.provider !== 'auto') return options.provider
    if (providerChoice && Date.now() - providerChoice.at < PROVIDER_TTL_MS) return providerChoice.task
    const task = ctx.translator.availableProviders(signal).then((available) => {
      const picked = PROVIDER_PREFERENCE.find((provider) => available.includes(provider))
      if (picked === undefined) {
        throw new Error('No DeepSeek translation route: configure a DeepSeek API key or account with deepseek-flash')
      }
      return picked
    })
    providerChoice = { at: Date.now(), task }
    task.catch(() => {
      if (providerChoice?.task === task) providerChoice = undefined
    })
    return task
  }

  /** Translate through the model chosen in settings; undefined when automatic DeepSeek is active. */
  async function translateWithModel(text, targetLanguage, sourceLanguage, signal) {
    const selection = settings.translationModel
    if (selection === undefined) return undefined
    const key = translationCacheKey(selection, targetLanguage, sourceLanguage, text)
    const cached = cachedTranslation(key)
    if (cached !== undefined) return cached
    const timeout = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(TRANSLATION_TIMEOUT_MS) : undefined
    const effective = timeout === undefined ? signal : AbortSignal.any(signal === undefined ? [timeout] : [signal, timeout])
    const prepared = await ctx.llm.prepareCall(
      { provider: selection.provider, model: selection.model },
      effective,
      (controls, model) => {
        // Translation never needs deep reasoning; use the cheapest advertised
        // effort, preferring an explicit off switch. Cap output at the model's
        // own default when that is smaller than our translation ceiling.
        const effort = model.reasoning?.efforts.find(({ id }) => id === 'off') ?? model.reasoning?.efforts[0]
        const maxTokens = Math.min(model.defaultMaxTokens ?? TRANSLATION_MAX_TOKENS, TRANSLATION_MAX_TOKENS)
        return {
          ...controls,
          maxTokens,
          ...effort === undefined ? {} : { reasoningEffort: effort.id },
        }
      },
    )
    const system = translationPrompt(targetLanguage, sourceLanguage)
    const messages = [{ role: 'user', content: [{ type: 'text', text }] }]
    let output = ''
    let terminal
    for await (const chunk of prepared.stream({ ...prepared.config, system, messages, signal: effective })) {
      if (chunk.type === 'text-delta') output += chunk.text
      else if (chunk.type === 'tool-call-delta') throw new Error('translation model returned a tool call')
      else if (chunk.type === 'finish') terminal = chunk.reason
    }
    effective?.throwIfAborted()
    if (terminal?.kind !== 'stop') {
      const failure = terminal?.failure
      const detail = failure === undefined
        ? ''
        : `: ${failure.code}${failure.status === undefined ? '' : ` HTTP ${failure.status}`}${failure.message === '' ? '' : ` — ${failure.message}`}`
      throw new Error(`translation model did not finish normally (${terminal?.kind ?? 'no finish'}${detail})`)
    }
    const translated = output.trim()
    if (translated === '') throw new Error('translation model returned empty text')
    rememberTranslation(key, translated)
    return translated
  }

  async function translateChunk(sessionId, text, targetLanguage, sourceLanguage, signal) {
    const selected = await translateWithModel(text, targetLanguage, sourceLanguage, signal)
    if (selected !== undefined) return selected
    const provider = await pickProvider(signal)
    const request = { text, targetLanguage, provider, sessionId }
    try {
      return await ctx.translator.translate(ctx.translator.resolve(request), signal)
    } catch (error) {
      if (error?.code !== 'TRANSLATION_SESSION_INACTIVE') throw error
      const sessionController = ctx.get('sessionController')
      if (sessionController === undefined) throw error
      const resolved = await sessionController.resolveAgent(sessionId)
      if ('error' in resolved) throw resolved.error
      signal?.throwIfAborted()
      return await ctx.translator.translate(ctx.translator.resolve(request), signal)
    }
  }

  /** One prompt translation with the increasing-wait retry policy applied. */
  const translateOnce = (sessionId, text, target, source, signal) => withRetry(
    () => translateProtected(text, {
      max: Math.max(200, (ctx.translator.maxTextChars ?? 4000) - 100),
      wanted: (body) => needsTranslation(body, { target, source }),
      translate: (body) => translateChunk(sessionId, body, target, source, signal),
    }),
    signal,
  )

  const blockFailure = (error, index) => Object.assign(
    new Error(String(error?.message ?? error)),
    { code: error?.code, blockIndex: index, cause: error },
  )

  /**
   * Translate one user message. Strict by default: any block that needs
   * translating and cannot be throws, so pre-step can refuse the step. With
   * `fallback` it keeps the original block and records a warning instead,
   * which is the pre-hold behavior.
   */
  async function translateUserMessage(sessionId, message, target, source, signal, { fallback = false } = {}) {
    const content = []
    // Originals ride on the model-invisible message source so the GUI can show them.
    const originals = []
    const warnings = []
    for (const [index, block] of message.content.entries()) {
      if (block?.type !== 'text' || !needsTranslation(block.text, { target, source })) {
        content.push(block)
        continue
      }
      let translated
      try {
        translated = await translateOnce(sessionId, block.text, target, source, signal)
        if (translated === undefined || translated.trim() === '') {
          throw Object.assign(new Error('translation changed code or links'), { code: 'protected-spans-changed' })
        }
      } catch (error) {
        if (signal.aborted) throw error
        if (!fallback) throw blockFailure(error, index)
        warnings.push({ index, code: error?.code ?? 'translation-failed' })
        logger.warn?.(`language-bridge: prompt translation failed, sending the original: ${error?.message ?? error}`)
      }
      // A false positive from detection comes back unchanged: nothing to show or toggle.
      if (translated === undefined || translated.trim() === block.text.trim()) {
        content.push(block)
        continue
      }
      originals.push({ index, text: block.text })
      content.push({ ...block, text: translated })
    }
    if (originals.length === 0 && warnings.length === 0) return message
    return { ...message, content, source: { ...message.source, languageBridge: { version: 2, targetLanguage: target, originals, warnings } } }
  }

  /** Mark a message the user chose to send untranslated so the GUI still shows the notice. */
  function markUntranslated(message, target, source) {
    const warnings = message.content
      .map((block, index) => (block?.type === 'text' && needsTranslation(block.text, { target, source })
        ? { index, code: 'translation-skipped' }
        : undefined))
      .filter((warning) => warning !== undefined)
    if (warnings.length === 0) return message
    return { ...message, source: { ...message.source, languageBridge: { version: 2, targetLanguage: target, originals: [], warnings } } }
  }

  function describeFailure(error) {
    return {
      code: error?.code ?? 'translation-failed',
      message: String(error?.message ?? error),
      ...typeof error?.blockIndex === 'number' ? { blockIndex: error.blockIndex } : {},
    }
  }

  /** What the composer banner needs; the held content itself stays on the Host. */
  const holdView = (hold) => ({
    turn: hold.turn,
    targetLanguage: hold.target,
    text: hold.messages
      .flatMap((message) => message.content.filter((block) => block?.type === 'text').map((block) => block.text))
      .join('\n\n'),
    error: hold.error,
    at: hold.at,
  })

  /** The original identity belonged to an inbox row that was discarded; send it as a new message. */
  const reissue = (message) => ({ ...message, id: randomUUID(), source: { kind: 'user' } })

  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    if (!options.translateInput || decision.kind !== 'enter') return decision
    const { agent, signal } = payload
    if (settings.mode === 'manual') {
      // The composer switch is a persistent per-Session opt-in. Tool
      // continuations and other non-user steps never consume it.
      const hasUserMessage = decision.messages.some((message) => message.role === 'user' && message.source?.kind === 'user')
      if (!hasUserMessage || !inputIntentOf(agent.id)) return decision
    }
    const authored = decision.messages.filter((message) =>
      message.role === 'user' && message.source?.kind === 'user' && Array.isArray(message.content))
    if (authored.length === 0) return decision
    // Consume the one-shot choice before any early return so it cannot leak to
    // an unrelated later message.
    const sendOriginal = skipOnce.delete(agent.id)
    const target = bridgeLanguage(payload.modelSelection?.model ?? routeOfAgent(agent)?.model)
    if (target === undefined) {
      // No longer bridged: nothing to translate, and any old hold is moot.
      holds.delete(agent.id)
      return decision
    }
    const source = userLanguage()
    if (sendOriginal) {
      // The user chose to send the original; keep the text and let the GUI say so.
      return {
        ...decision,
        messages: decision.messages.map((message) =>
          authored.includes(message) ? markUntranslated(message, target, source) : message),
      }
    }
    const fallback = settings.onTranslationFailure !== 'hold'
    try {
      const messages = []
      for (const message of decision.messages) {
        messages.push(authored.includes(message)
          ? await translateUserMessage(agent.id, message, target, source, signal, { fallback })
          : message)
      }
      holds.delete(agent.id)
      return messages.some((message, index) => message !== decision.messages[index])
        ? { ...decision, messages }
        : decision
    } catch (error) {
      if (signal.aborted) throw error
      holds.set(agent.id, {
        // Pre-step rejects every claimed message, so hold them all for the retry.
        messages: authored,
        turn: payload.turn,
        target,
        sourceLanguage: source,
        error: describeFailure(error),
        at: Date.now(),
      })
      logger.warn?.(`language-bridge: prompt translation failed; holding the message: ${error?.message ?? error}`)
      return { kind: 'reject' }
    }
  })

  const reply = (status, value) => new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

  async function modelOfSession(sessionId) {
    let route = routes.get(sessionId)
    if (route === undefined) {
      const agent = ctx.get('agents')?.get(sessionId)
      if (agent !== undefined) route = routeOfAgent(agent)
    }
    if (route === undefined) {
      const resolved = await ctx.get('sessionController')?.resolveAgent(sessionId)
      if (resolved && 'agent' in resolved) route = routeOfAgent(resolved.agent)
    }
    return route?.model
  }

  const settingsView = () => ({
    mode: settings.mode,
    onTranslationFailure: settings.onTranslationFailure,
    workingLanguagePrompt: settings.workingLanguagePrompt,
    rules: settings.rules,
    userLanguage: settings.userLanguage,
    resolvedUserLanguage: userLanguage() ?? null,
    translationModel: settings.translationModel ?? null,
    translateInput: options.translateInput,
    translateOutput: options.translateOutput,
  })

  ctx.connection.fetch.register({
    path: `${API}/input-intent`,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      if (request.method === 'GET') {
        const sessionId = new URL(request.url).searchParams.get('sessionId')
        if (sessionId === null || sessionId === '') return reply(400, { error: 'sessionId is required' })
        return reply(200, { translate: inputIntentOf(sessionId) })
      }
      let body
      try {
        body = await request.json()
      } catch {
        return reply(400, { error: 'invalid JSON body' })
      }
      const { sessionId, translate } = body ?? {}
      if (typeof sessionId !== 'string' || sessionId === '' || typeof translate !== 'boolean') {
        return reply(400, { error: 'sessionId and translate are required' })
      }
      return reply(200, { translate: setInputIntent(sessionId, translate) })
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/models`,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async () => {
      try {
        return reply(200, { models: await listTranslationModels() })
      } catch (error) {
        logger.warn?.(`language-bridge: could not list translation models: ${error?.message ?? error}`)
        return reply(502, { error: 'could not list models' })
      }
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/settings`,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      if (request.method === 'GET') return reply(200, settingsView())
      let body
      try {
        body = await request.json()
      } catch {
        return reply(400, { error: 'invalid JSON body' })
      }
      const { rules, errors } = validateRules(body?.rules)
      const language = validateUserLanguage(body?.userLanguage)
      if (language === undefined) errors.push({ index: -1, field: 'userLanguage', code: 'invalid-language' })
      const patch = { rules, userLanguage: language }
      if (Object.prototype.hasOwnProperty.call(body ?? {}, 'mode')) {
        const mode = normalizeMode(body.mode)
        if (mode === undefined) errors.push({ index: -1, field: 'mode', code: 'invalid-mode' })
        else patch.mode = mode
      }
      if (Object.prototype.hasOwnProperty.call(body ?? {}, 'onTranslationFailure')) {
        const failure = normalizeFailureMode(body.onTranslationFailure)
        if (failure === undefined) errors.push({ index: -1, field: 'onTranslationFailure', code: 'invalid-failure-mode' })
        else patch.onTranslationFailure = failure
      }
      if (Object.prototype.hasOwnProperty.call(body ?? {}, 'workingLanguagePrompt')) {
        const prompt = normalizeWorkingLanguagePrompt(body.workingLanguagePrompt)
        if (prompt === undefined) errors.push({ index: -1, field: 'workingLanguagePrompt', code: 'invalid-prompt-mode' })
        else patch.workingLanguagePrompt = prompt
      }
      if (Object.prototype.hasOwnProperty.call(body ?? {}, 'translationModel')) {
        const selected = normalizeTranslationModel(body.translationModel)
        if (body.translationModel !== null && selected === undefined) {
          errors.push({ index: -1, field: 'translationModel', code: 'invalid-model' })
        } else if (selected !== undefined) {
          const available = await listTranslationModels()
          if (!available.some((entry) => sameModel(entry, selected))) {
            errors.push({ index: -1, field: 'translationModel', code: 'model-unavailable' })
          }
        }
        patch.translationModel = selected ?? null
      }
      if (errors.length > 0) return reply(422, { errors })
      try {
        persist(patch)
        // Manual input switches have no meaning in automatic mode.
        if (patch.mode === 'auto') inputIntents.clear()
      } catch (error) {
        logger.warn?.(`language-bridge: could not save settings: ${error?.message ?? error}`)
        return reply(500, { error: 'could not save settings' })
      }
      return reply(200, settingsView())
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/locale`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const locale = await request.json().then((body) => body?.locale, () => undefined)
      if (fromUiLocale(locale) === undefined) return reply(400, { error: 'invalid locale' })
      if (locale !== settings.uiLocale) {
        try {
          persist({ uiLocale: locale })
        } catch (error) {
          // Keep following the locale for this run even if it cannot be saved.
          settings = { ...settings, uiLocale: locale }
          logger.warn?.(`language-bridge: could not save the UI locale: ${error?.message ?? error}`)
        }
      }
      return reply(200, settingsView())
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/translate`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      let body
      try {
        body = await request.json()
      } catch {
        return reply(400, { error: 'invalid JSON body' })
      }
      const { sessionId, text, models } = body ?? {}
      if (typeof sessionId !== 'string' || typeof text !== 'string') return reply(400, { error: 'sessionId and text are required' })
      if (!options.translateOutput) return reply(200, { skipped: 'disabled' })
      const target = userLanguage()
      if (target === undefined) return reply(200, { skipped: 'no-user-language' })
      try {
        const candidates = Array.isArray(models) && models.length > 0 ? models : [await modelOfSession(sessionId)]
        const source = candidates.map(bridgeLanguage).find((language) => language !== undefined)
        if (source === undefined) return reply(200, { skipped: 'not-bridged' })
        if (!needsTranslation(text, { target, source })) return reply(200, { skipped: 'already-translated' })
        const translated = await translateOnce(sessionId, text, target, source, request.signal)
        if (translated === undefined) return reply(502, { error: 'translation changed code or links' })
        if (translated.trim() === text.trim()) return reply(200, { skipped: 'already-translated' })
        return reply(200, { text: translated })
      } catch (error) {
        logger.warn?.(`language-bridge: reply translation failed: ${error?.message ?? error}`)
        return reply(502, { error: error?.code ?? error?.message ?? 'translation failed' })
      }
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/hold`,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: async (request) => {
      const sessionId = new URL(request.url).searchParams.get('sessionId')
      if (sessionId === null || sessionId === '') return reply(400, { error: 'sessionId is required' })
      const hold = holds.get(sessionId)
      return reply(200, { hold: hold === undefined ? null : holdView(hold) })
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/hold/resend`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      let body
      try {
        body = await request.json()
      } catch {
        return reply(400, { error: 'invalid JSON body' })
      }
      const { sessionId, sendOriginal } = body ?? {}
      if (typeof sessionId !== 'string' || sessionId === '') return reply(400, { error: 'sessionId is required' })
      const hold = holds.get(sessionId)
      if (hold === undefined) return reply(409, { error: 'nothing is held for this session' })
      const agent = ctx.get('agents')?.get(sessionId)
      if (agent === undefined) return reply(409, { error: 'session is not live' })
      // Claim the hold before any await so a double click cannot send twice.
      holds.delete(sessionId)
      const send = () => {
        try {
          for (const message of hold.messages) agent.followup(reissue(message))
        } catch (error) {
          holds.set(sessionId, hold)
          throw error
        }
      }
      if (sendOriginal === true) {
        skipOnce.add(sessionId)
        try {
          send()
        } catch (error) {
          skipOnce.delete(sessionId)
          return reply(409, { error: String(error?.message ?? error) })
        }
        return reply(202, { accepted: true, untranslated: true })
      }
      const target = bridgeLanguage(await modelOfSession(sessionId))
      if (target !== undefined) {
        // Retry strictly here so the banner can report the result immediately;
        // the successful chunks are cached and reused when pre-step runs again.
        const source = userLanguage()
        try {
          for (const message of hold.messages) {
            await translateUserMessage(sessionId, message, target, source, request.signal)
          }
        } catch (error) {
          if (request.signal?.aborted) {
            // The browser gave up on the click; keep the message and its first error.
            holds.set(sessionId, hold)
            return reply(499, { error: 'request aborted' })
          }
          hold.error = describeFailure(error)
          hold.at = Date.now()
          holds.set(sessionId, hold)
          logger.warn?.(`language-bridge: retry translation failed: ${error?.message ?? error}`)
          return reply(502, { hold: holdView(hold) })
        }
      }
      try {
        send()
      } catch (error) {
        return reply(409, { error: String(error?.message ?? error) })
      }
      return reply(202, { accepted: true })
    },
  })

  ctx.connection.fetch.register({
    path: `${API}/hold/release`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      let body
      try {
        body = await request.json()
      } catch {
        return reply(400, { error: 'invalid JSON body' })
      }
      const { sessionId } = body ?? {}
      if (typeof sessionId !== 'string' || sessionId === '') return reply(400, { error: 'sessionId is required' })
      return reply(200, { released: holds.delete(sessionId) })
    },
  })
}
