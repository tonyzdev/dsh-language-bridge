/** Model-language rules, language tags, and validation of saved settings. Pure. */

// The GPT pattern needs its boundaries: a bare `gpt` also matches ids like `egpt-1` or `gptoss`.
export const DEFAULT_RULES = Object.freeze([
  Object.freeze({ match: 'claude', language: 'en' }),
  Object.freeze({ match: 'gemini', language: 'en' }),
  Object.freeze({ match: '(^|[^a-z0-9])(chat)?gpt($|[^a-z])', language: 'en' }),
])

/** Canonical BCP 47 tag, or undefined. The primary subtag must be a real 2-3 letter code. */
export function canonicalLanguage(tag) {
  if (typeof tag !== 'string') return undefined
  try {
    const canonical = Intl.getCanonicalLocales(tag.trim())[0]
    return /^[a-z]{2,3}(-|$)/.test(canonical) ? canonical : undefined
  } catch {
    return undefined
  }
}

/** Same language and script; regional variants (`en-US`, `en-GB`) count as the same. */
export function sameLanguage(a, b) {
  try {
    const left = new Intl.Locale(a).maximize()
    const right = new Intl.Locale(b).maximize()
    return left.language === right.language && left.script === right.script
  } catch {
    return false
  }
}

/** English name of a language, for the system prompt. */
export function languageName(tag) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(tag) ?? tag
  } catch {
    return tag
  }
}

/** The GUI's bare `zh` means Simplified; this also matches translations the old bridge saved under `zh-CN`. */
export function fromUiLocale(locale) {
  if (locale === 'zh') return 'zh-CN'
  return canonicalLanguage(locale)
}

/**
 * Validate an ordered rule list.
 * @returns the cleaned `rules`, plus `errors` naming each bad row and field.
 */
export function validateRules(input) {
  if (!Array.isArray(input)) return { rules: [], errors: [{ index: -1, field: 'rules', code: 'not-a-list' }] }
  const rules = []
  const errors = []
  input.forEach((row, index) => {
    const match = typeof row?.match === 'string' ? row.match.trim() : ''
    const language = canonicalLanguage(row?.language)
    let valid = true
    if (match === '') {
      errors.push({ index, field: 'match', code: 'empty' })
      valid = false
    } else {
      try {
        new RegExp(match, 'i')
      } catch {
        errors.push({ index, field: 'match', code: 'invalid-regex' })
        valid = false
      }
    }
    if (language === undefined) {
      errors.push({ index, field: 'language', code: 'invalid-language' })
      valid = false
    }
    if (valid) rules.push({ match, language })
  })
  return { rules, errors }
}

/** Translation mode; anything invalid falls back to automatic on read, and is rejected on save. */
export function normalizeMode(input) {
  return input === 'auto' || input === 'manual' ? input : undefined
}

/**
 * What a failed prompt translation does: `fallback` sends the original text,
 * `hold` keeps it for an explicit retry. Invalid values are rejected on save
 * and ignored on read.
 */
export function normalizeFailureMode(input) {
  return input === 'fallback' || input === 'hold' ? input : undefined
}

/**
 * Whether bridged models are asked to work in their rule language. Off by
 * default: models already answer in the language of the input, and the rule
 * forces the working language even when nothing was translated.
 */
export function normalizeWorkingLanguagePrompt(input) {
  return typeof input === 'boolean' ? input : undefined
}

/** `auto` or a canonical tag; undefined when invalid. */
export function validateUserLanguage(input) {
  if (typeof input === 'string' && input.trim().toLowerCase() === 'auto') return 'auto'
  return canonicalLanguage(input)
}

/**
 * Shape of a saved translation route. `null`/undefined means the automatic
 * DeepSeek Flash route. Existence of the route is checked by the Host against
 * the live model catalog, not here.
 */
export function normalizeTranslationModel(input) {
  if (input === null || input === undefined) return undefined
  if (typeof input !== 'object') return undefined
  const provider = typeof input.provider === 'string' ? input.provider.trim() : ''
  const model = typeof input.model === 'string' ? input.model.trim() : ''
  return provider === '' || model === '' ? undefined : { provider, model }
}

export function compileRules(rules) {
  return rules.map(({ match, language }) => ({ pattern: new RegExp(match, 'i'), language }))
}

/** Working language of a model: the first matching rule wins; no match means not bridged. */
export function modelLanguage(compiled, model) {
  if (typeof model !== 'string' || model === '') return undefined
  return compiled.find(({ pattern }) => pattern.test(model))?.language
}

/** Resolve `auto` from the UI locale the browser last reported; undefined until one is known. */
export function effectiveUserLanguage(userLanguage, uiLocale) {
  if (userLanguage !== 'auto') return userLanguage
  return uiLocale === undefined ? undefined : fromUiLocale(uiLocale)
}

/**
 * Layer saved GUI settings over patch-file config over defaults.
 * Bad rows are dropped and reported, so one typo cannot switch the plugin off or break a turn.
 */
export function resolveSettings(config = {}, saved = {}) {
  const issues = []
  const pick = (source) => {
    const { rules, errors } = validateRules(source)
    issues.push(...errors)
    return rules
  }
  const rules = saved.rules !== undefined ? pick(saved.rules)
    : config.rules !== undefined ? pick(config.rules)
      : DEFAULT_RULES.map((rule) => ({ ...rule }))
  const userLanguage = validateUserLanguage(saved.userLanguage) ?? validateUserLanguage(config.userLanguage) ?? 'auto'
  // A saved `null` is an explicit return to automatic DeepSeek Flash and must
  // override a model seeded in the patch file.
  const translationModel = saved.translationModel !== undefined
    ? normalizeTranslationModel(saved.translationModel)
    : normalizeTranslationModel(config.translationModel)
  const mode = normalizeMode(saved.mode) ?? normalizeMode(config.mode) ?? 'auto'
  // The default stays backward compatible; the GUI switch opts into holding.
  const onTranslationFailure = normalizeFailureMode(saved.onTranslationFailure)
    ?? normalizeFailureMode(config.onTranslationFailure)
    ?? 'fallback'
  const workingLanguagePrompt = normalizeWorkingLanguagePrompt(saved.workingLanguagePrompt)
    ?? normalizeWorkingLanguagePrompt(config.workingLanguagePrompt)
    ?? false
  return {
    rules,
    userLanguage,
    mode,
    translationModel,
    onTranslationFailure,
    workingLanguagePrompt,
    uiLocale: typeof saved.uiLocale === 'string' ? saved.uiLocale : undefined,
    issues,
  }
}

/** Short rule for the system prompt. It makes the language likely, it cannot enforce it. */
export function workingLanguageRule(language) {
  const name = `${languageName(language)} (${language})`
  return `Working language: reason and reply in ${name}, including when instructions, tool output, file contents or user messages arrive in another language. User messages may have been machine-translated into ${languageName(language)}, and your replies are translated for the user separately, so do not translate them yourself. Content the user explicitly requests in a specific language, such as a file or a translation, is still written in that language.`
}
