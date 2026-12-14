<div align="center">

<img src="icon.svg" width="88" alt="">

# dsh-language-bridge

**Give each model a working language** — you write in your own language, the model answers in its working language, and DeepSeek Flash or a model you choose translates in between.

<img src="https://img.shields.io/badge/DeepSeek_Harness-community_plugin-4d6bfe?style=flat-square" alt="DeepSeek Harness community plugin">
<img src="https://img.shields.io/badge/translation-DeepSeek_Flash-4d6bfe?style=flat-square" alt="Translation: DeepSeek Flash">
<img src="https://img.shields.io/badge/UI-8_languages-555?style=flat-square" alt="UI in 8 languages">

[中文](README.md) · **English** · [日本語](README.ja.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Português](README.pt.md)

[Features](#features) · [Installation](#installation) · [Settings](#settings) · [How it works](#how-it-works) · [Language detection](#language-detection) · [Known limitations](#known-limitations)

</div>

<br>

A community plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). You type in your own language, the plugin translates it into the model's working language before it is sent, and the model's reply is translated back into your language and shown in place. DeepSeek Flash translates by default; the settings page can also use any configured text model. Any language and any model can be configured — for example, you write in Spanish, Claude and Gemini are set to English, and some Chinese model is set to `zh-CN`.

<p align="center">
  <img src="docs/demo.gif" width="932" alt="Asking Claude a question in Chinese: the model receives English and answers in English, the UI shows the Chinese translation; “View original” and “View sent text” toggle between them">
</p>

<p align="center"><sub>Your language is <code>auto</code> (following the Chinese interface) and Claude's working language is English. Once the reply finishes it is swapped for Chinese; "View original" (查看原文) shows the model's English reply, and "View sent text" (查看发送内容) shows the English that was actually sent to the model. The demo was recorded with the Chinese interface, so the captions and buttons appear in Chinese.</sub></p>

## Features

- 🧩 **Choose the translator** — DeepSeek Flash by default, or any configured text model from the list; the same model translates input and replies.
- 🕹️ **Automatic / manual mode** — automatic keeps the old behavior; in manual mode the “Translate input” switch in the composer controls input translation, replies are not translated automatically, and the reply’s Translate button does it on demand.
- 🧭 **Model → language rules** — an ordered list; model ids are matched by regex (case-insensitive) and the first match wins. Models that match nothing are left untouched.
- 🌐 **Your language** — any BCP 47 code (`es`, `ja`, `zh-CN`…), or `auto` to follow the interface language.
- ➡️ **Input translation** — translates what you wrote into the working language before sending. Code blocks, inline code, links and `@paths` are kept as is.
- ⬅️ **Reply translation** — after each turn the reply is swapped for its translation, with "View original / View translation" toggling in place. Thinking content is not translated.
- 📌 **Optional working-language rule** — off by default, because a model already answers in the language it was asked in. When enabled, bridged models get a system-prompt rule asking them to think and answer in the working language even when tool output arrives in another language; a manual-mode session whose input switch is off never gets it.
- ⚠️ **Failures are visible, and can be held** — every input translation is retried first, with increasing waits. By default a failure still sends the original text so the turn is not lost, and a warning appears under the message. The settings page can instead choose **do not send**: the Host keeps the message and a banner above the composer offers Retry, Send the original anyway, and Put back in the composer.
- 🆓 **Same language, zero cost** — when your language and the model's working language are the same (e.g. `en-GB` and `en`), nothing is translated, no system prompt is added and nothing is charged.

<p align="center">
  <img src="docs/translation-failed.png" width="740" alt="When translation fails, the message shows “⚠ Translation failed: the model received your original text” underneath">
  <br>
  <sub>The screenshot shows the default: a failed translation still sends the original text and warns under the message. Choose “Do not send” to hold it for a retry instead.</sub>
</p>

## Installation

**Requirements:** DeepSeek Harness (tested with 0.2.1-rc.5 and 0.3.0-rc.1 on Linux). The automatic route needs a DeepSeek API key or a signed-in DeepSeek account; you can also select any configured text model on the settings page, which needs no DeepSeek credentials.

**Quickest:** paste this into any DSH chat and let the agent install it:

```text
Install the DeepSeek Harness plugin https://github.com/tonyzdev/dsh-language-bridge into my current profile. If you have the plugin_manager tool, call install_bundle to install and enable it. Otherwise read the profile name ($DSH_PROFILE in bash, $env:DSH_PROFILE in PowerShell) and run `dsh plugin --profile <profile> add github:tonyzdev/dsh-language-bridge`, using the bundled CLI next to app.asar (runtime/cli/bin/dsh, or dsh.cmd on Windows) when the profile is desktop; ask for sandbox approval if needed. Do not edit profile files by hand.
```

On the Harness Plugins page, click **Add plugin** and enter the address below. When it finishes, click **Enable now**. If the plugin's buttons don't appear, refresh the page or restart DeepSeek Harness.

```
https://github.com/tonyzdev/dsh-language-bridge
```

<details>
<summary><b>Installing or removing from the command line</b></summary>

<br>

Fully quit DeepSeek Harness first, then run (this is the `dsh` path on macOS):

```sh
DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
"$DSH" plugin --profile desktop add github:tonyzdev/dsh-language-bridge
```

To work on the code, clone it and install it as a link, so your edits apply to that copy directly:

```sh
git clone https://github.com/tonyzdev/dsh-language-bridge ~/.dsh/local-plugins/dsh-language-bridge
"$DSH" plugin --profile desktop add link:$HOME/.dsh/local-plugins/dsh-language-bridge
```

To remove it, uninstall it on the Plugins page, or quit Harness and run:

```sh
"$DSH" plugin --profile desktop remove dsh-language-bridge
```

</details>

## Settings

Open Plugins → Language Bridge. Changes take effect from the next step after saving; no restart needed.

<p align="center">
  <img src="docs/settings.gif" width="833" alt="Adding the rule qwen → zh-CN: an invalid regex is flagged immediately, Test a model id shows which rule matches, and the change applies after Save">
</p>

| Field | Description |
| --- | --- |
| **Translation mode** | `Automatic` translates input and replies. `Manual` uses the “Translate input” switch at the left of the composer for input; replies are not translated automatically and use their Translate button. |
| **When input translation fails** | `Send the original text` keeps the old behavior: the message is sent untranslated and warned under the bubble. `Do not send` rejects the step, keeps the message on the Host, and shows a banner above the composer with Retry, Send the original anyway, and Put back in the composer. |
| **Reply language** | Off by default: the model answers in the language of your input, translated or not. When on, bridged models get a system-prompt rule to think and answer in their working language, even when another language arrives in tool output or files; in manual mode it applies only while “Translate input” is on. |
| **Your language** | With `auto`, the browser reports the interface language to the Host, which stores it; an interface language of `zh` is treated as `zh-CN`. |
| **Model rules** | Rules can be added, removed and moved up or down. Regexes and language codes are validated live in the form; you cannot save while there are errors. |
| **Translation model** | `Automatic: DeepSeek Flash` uses a DeepSeek API key or account. You can also pick any text model configured in the Host; input and replies are then translated by that model. |
| **Test a model id** | Enter a model id to see which rule it matches and whether translation would apply. |

Input translation is retried before a failure is reported: the default waits are 0.5 s, 1.5 s and 4 s, configurable with `retryDelays` in the patch file. A held message lives in Host memory only — a page refresh keeps it, a Host restart drops it, and nothing was ever sent.

In manual mode, a per-session “Translate input” switch sits at the left of the composer. While it is on, every input sent in that session is translated until you turn it off; it is not written to the session log, and a refresh reads its state back from the Host. The reply button sits on the last assistant message of each turn and translates that turn’s text.

**Default rules**

| Model id regex | Working language |
| --- | :---: |
| `claude` | `en` |
| `gemini` | `en` |
| `(^\|[^a-z0-9])(chat)?gpt($\|[^a-z])` | `en` |

The GPT rule has boundaries: it matches `gpt-5`, `openai/gpt-4o`, `chatgpt-4o` and `gpt-oss` without accidentally matching ids like `egpt-1` or `mygpt`.

> [!TIP]
> Settings are stored in `$DSH_HOME/storages/language-bridge.json` (`DSH_HOME` defaults to `~/.dsh`), which takes precedence over `cordis.patch.yml`. You can also set initial values in `cordis.patch.yml` with `rules`, `userLanguage`, `translationModel` and `mode` (`auto` / `manual`), and adjust behaviour with `provider` (`auto` / `deepseek-official` / `deepseek-account`), `translateInput` and `translateOutput`.

## How it works

```mermaid
flowchart LR
    A([Your input]) -- Language detection --> B[DeepSeek Flash / selected<br/>translation]
    B --> C[["Model<br/>working language / optional rule"]]
    C -- Language detection --> D[DeepSeek Flash / selected<br/>translation]
    D --> E([Reply you see])
    classDef tr fill:#4d6bfe,stroke:#4d6bfe,color:#fff
    classDef model fill:#1f2335,stroke:#4d6bfe,color:#fff
    class B,D tr
    class C model
```

<p align="center"><sub>When language detection finds the text is already in the target language, translation is skipped and the text is sent or shown as is.</sub></p>

| File | Where | Role |
| --- | :---: | --- |
| `index.js` | Host | Translates input in `agent/pre-step` with retries and optional holding; system-prompt section; `/api/language-bridge/*` endpoints (reply translation, model list, input switch, held messages, reading/writing settings, reporting the interface language; owner only) |
| `rules.js` | Shared | Rule matching, language-code and translation-model validation, settings merging, system-prompt text (pure functions) |
| `translate.js` | Host | Prompt and cache key for the selected-model route (pure functions) |
| `detect.js` | Shared | Decides whether a text still needs translating (pure functions) |
| `protect.js` | Shared | Protects code and links with placeholders, translates in chunks |
| `client.js` | Browser | In-place replacement and toggling of replies, the manual Translate button, the composer input switch, a wrapper around user messages with "View sent text / View original" and the failure warning below the bubble, the held-message banner above the composer, the settings page |
| `cordis.patch.yml` | Patch | Inserts the translator service entry and this plugin's entry |

<details>
<summary><b>Implementation details</b></summary>

<br>

- Automatic translation goes through dsh's bundled `@deepseek-ai/dsh-experimental-translator`, preferring `deepseek-official` (API key) and falling back to `deepseek-account`. Paid results are stored in the session, so reopening it is not charged again.
- A selected translation model is called directly through `ctx.llm`; its translations are cached in Host memory, so a process restart charges again and nothing is written to the session.
- Originals are stored in the message's `source.languageBridge`; the model never sees them, they are only used for display.
- Only messages you wrote are translated; system-injected context and sub-agent messages are not.
- The manual-mode input switch is per-session Host runtime state, not a saved setting; switching back to automatic clears it.
- If the translation model drops a placeholder, the plugin falls back to translating only the text between placeholders, so code and links are never lost.
- The settings page uses the `plugins.bundle.config` slot of the plugin detail page rather than the Harness's built-in config form: the latter requires `schemastery`, which a local plugin installed via `link:` cannot resolve.

</details>

## Language detection

`needsTranslation(text, { target, source })` decides whether a piece of text still needs translating into `target`, checking in order:

1. **Strip non-prose** — protected fragments and code-like tokens (`parseConfig`, `foo_bar`, `src/app.ts`, `v2`, `--flag`, abbreviations). If no letters remain, nothing is translated.
2. **Compare scripts** — the target language's script is inferred with `Intl.Locale`, so no language table is needed. If another non-Latin script makes up a large enough share, translate. When the target is not a Latin script, Latin letters only count as foreign above 60%, because English terms mixed into Chinese, Japanese, Korean or Russian text are very common.
3. **Compare function words** — languages that share a script (such as Spanish and English) are told apart with a built-in table of function words for 17 languages. If another language clearly dominates, translate; if the target language clearly dominates, do not.
4. **Still undecided** — skip translation only when your language and the target use different scripts (a Japanese user typing `run tests`); translate in every other case.

> [!IMPORTANT]
> The trade-off is **better to over-translate than to miss a translation**. An extra translation only costs a small translation fee, and if the translation comes out identical to the original it is not swapped in and no toggle button is shown; a missed translation means the model receives text in the wrong language and nobody notices.

The price:

- A Spanish user typing a short phrase with no function words, like `run tests`, triggers one extra call;
- Same-script language pairs without a function-word table (say an Indonesian user with a Swahili model) trigger one call per segment;
- Text made only of Han characters cannot be told apart as Chinese or Japanese, or Simplified or Traditional, so it is treated as needing translation.

## Upgrading from claude-zh-bridge

This plugin replaces `claude-zh-bridge`, its Chinese-only predecessor. If you never used it, skip this section.

> [!WARNING]
> Do not enable both plugins at once, or everything gets translated twice. Uninstall the old plugin on the Plugins page first, or from the command line:
>
> ```sh
> DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
> "$DSH" plugin --profile desktop remove @local/claude-zh-bridge
> ```

Old sessions are unaffected: originals the old plugin stored in `source.claudeZhBridge` still display. The translation cache key includes the text fragment, the language and the route, and this plugin keeps the same placeholder and chunking scheme (guaranteed by unit tests), so when your language resolves to `zh-CN`, translations you already paid for in old sessions are reused directly.

## Development

```sh
node --test test/*.test.js
```

The tests cover rule ordering and matching, language detection (Latin↔Latin; CJK/Cyrillic/Arabic/Devanagari in both directions; mixed-in identifiers), protected fragments, placeholder fallback, automatic/manual modes, the input switch, translation-model validation and the selected-model route, retry backoff and failure-mode merging, holding a failed prompt and retrying/releasing/sending it anyway, as well as reading the legacy field and displaying the failure warning.

> [!NOTE]
> After changing `index.js` or `cordis.patch.yml`, restart DeepSeek Harness; if the UI does not change after editing `client.js`, reinstall and refresh the page.

## Known limitations

> [!CAUTION]
> **The optional system-prompt rule raises the odds; it cannot force anything.** Models have been seen ignoring it in testing: when translation failed and Claude received Japanese directly, it answered in Japanese; when the rule was added mid-session, Gemini Flash Lite with existing Spanish history kept answering in Spanish. A reply that is already in your language is not translated again.

- How much thinking content you can see depends on the model route and may be only a summary; when it is not visible, there is no way to confirm which language the model thinks in.
- Only code blocks, inline code, links and `@paths` are protected. Commands and quoted text without backticks get translated too, e.g. the string inside `printf "..."`. Put anything you do not want translated in backticks. A stretch of Chinese inside an English sentence is also translated.
- Session logs and the model's input contain the translation (the plugin can only rewrite a message before it is written); the original is used for display only.
- In automatic mode the reply is swapped for its translation only after the turn ends; while it is being generated you see the model's original text.
- With `auto`, the plugin cannot tell whether the languages match until the browser has reported the interface language; until then it relies on language detection alone.
- Every uncached segment of text is one paid request: DeepSeek Flash on the automatic route, or the selected model.
- A selected translation model keeps its translations only in Host memory for the life of the process.
- In hold mode the held message lives in Host memory: a page refresh keeps the banner, a Host restart drops it along with the retry. Sending another message that translates successfully also clears the held text; use Put back in the composer first if you want to keep it.
- In hold mode a failed steering message rejects the step it was claimed for, so the running turn ends; the whole claimed batch is held and resent as normal turns.
- The manual-mode input switch is per-session and persistent, not one-shot; switching to automatic clears it.
- Button and warning text is available in eight languages: Chinese, English, Japanese, Spanish, French, German, Russian and Portuguese; the settings page is Chinese and English only, with English shown for other languages.
- When enabled together with the official reasoning-translation bundle (推理翻译), each mounts its own translator service and the two may conflict.
- The plugin wraps the shipped user-message renderer instead of rebuilding the bubble; the original/sent toggle and failure warning sit below the bubble. A Harness upgrade that changes the Chat node interface may still need adjustment, but the plugin no longer depends on CSS Modules hash names.
