<div align="center">

<img src="icon.svg" width="88" alt="">

# dsh-language-bridge

**给每个模型指定一种工作语言** —— 你用自己的语言输入，模型用它的工作语言回答，翻译由 DeepSeek Flash 或你选择的任意已配置文本模型完成。

<img src="https://img.shields.io/badge/DeepSeek_Harness-社区插件-4d6bfe?style=flat-square" alt="DeepSeek Harness 社区插件">
<img src="https://img.shields.io/badge/翻译-DeepSeek_Flash-4d6bfe?style=flat-square" alt="翻译：DeepSeek Flash">
<img src="https://img.shields.io/badge/界面-8_种语言-555?style=flat-square" alt="界面 8 种语言">

**中文** · [English](README.en.md) · [日本語](README.ja.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Português](README.pt.md)

[功能](#功能) · [安装](#安装) · [设置](#设置) · [工作原理](#工作原理) · [语言检测](#语言检测) · [已知限制](#已知限制)

</div>

<br>

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 社区插件。你用自己的语言输入，DeepSeek Flash 把它翻译成模型的工作语言再发送；模型的回答再翻译回你的语言，显示在原位。任何语言、任何模型都可以配置——例如你用西班牙语，Claude 和 Gemini 设为英语，某个中文模型设为 `zh-CN`。

<p align="center">
  <img src="docs/demo.gif" width="932" alt="用中文向 Claude 提问：模型收到英文、用英文回答，界面显示中文译文；「查看原文」「查看发送内容」可以切换">
</p>

<p align="center"><sub>你的语言为 <code>auto</code>（跟随中文界面），Claude 的工作语言为英语。回答结束后自动换成中文；「查看原文」显示模型的英文回答，「查看发送内容」显示实际发给模型的英文。</sub></p>

## 功能

- 🧩 **翻译模型可选** — 默认用 DeepSeek Flash；也可以从已配置的模型列表中选择任意文本模型，输入和回答都用它翻译。
- 🕹️ **自动 / 手动模式** — 自动模式照旧；手动模式下，输入框左侧的“翻译输入”开关控制输入是否翻译，回答不自动翻译，点回复下方的“翻译”按钮才翻译。
- 🧭 **模型 → 语言规则** — 有序列表，模型 id 用正则匹配（不区分大小写），第一条命中的生效；没有命中的模型保持原样。
- 🌐 **你的语言** — 任意 BCP 47 代码（`es`、`ja`、`zh-CN`…），或 `auto` 跟随界面语言。
- ➡️ **输入翻译** — 发送前把你写的文字翻译成工作语言；手动模式下由输入框开关决定。代码块、行内代码、链接、`@路径` 原样保留。
- ⬅️ **回答翻译** — 自动模式在一轮结束后换成译文；手动模式点“翻译”才翻译。翻译存在后，在「显示原文 / 显示翻译」之间原位切换。思考内容不翻译。
- 📌 **可选的工作语言提示** — 默认关闭，因为模型本来就会用你提问的语言回答。打开后，对桥接的模型在系统提示里加一条规则，要求它即使收到其他语言的工具输出也用工作语言思考和回答；手动模式下“翻译输入”开关关闭的会话不加。
- ⚠️ **失败可见，也可以拦下** — 每次输入翻译都会先重试，等待时间逐次递增。默认失败时照常发送原文，不丢这一轮，并在消息下方显示警告；设置页可以改成**不发送**：原文留在 Host，输入框上方出现横幅，可重试、仍然发送原文或放回输入框。
- 🆓 **同语言零成本** — 你的语言和模型的工作语言相同（如 `en-GB` 与 `en`）时，不翻译、不加系统提示、不产生费用。

<p align="center">
  <img src="docs/translation-failed.png" width="740" alt="翻译失败时，消息下方显示「翻译失败，模型收到的是未翻译的原文」">
  <br>
  <sub>截图是默认行为：翻译失败照常发出原文并在消息下方警告。改成「不发送」后会留下消息等待重试。</sub>
</p>

## 安装

**需要**：DeepSeek Harness（已在 Linux 上测试 0.2.1-rc.5 和 0.3.0-rc.1）。默认翻译路由需要配置 DeepSeek API key 或登录 DeepSeek 账号；也可以在设置里改选任意已配置的文本模型，此时不再需要 DeepSeek 凭据。

**最快**：把下面这句话发给 DSH 里的任意会话，让它自己安装：

```text
帮我把 DeepSeek Harness 插件 https://github.com/tonyzdev/dsh-language-bridge 安装到当前 profile。有 plugin_manager 工具就直接调用 install_bundle 安装并启用；否则读取 profile 名（bash 用 $DSH_PROFILE，PowerShell 用 $env:DSH_PROFILE），运行 `dsh plugin --profile <profile> add github:tonyzdev/dsh-language-bridge`，profile 为 desktop 时用 app.asar 同级 runtime/cli/bin 下自带的 dsh（Windows 为 dsh.cmd）；受沙箱限制时申请审批。不要手动改 profile 文件。
```

在 Harness 的「插件」页点 **添加插件**，填入下面的地址；安装完成后点 **立即启用**；若插件的按钮没有出现，刷新页面或重启 DeepSeek Harness。

```
https://github.com/tonyzdev/dsh-language-bridge
```

<details>
<summary><b>用命令行安装或移除</b></summary>

<br>

先完全退出 DeepSeek Harness，再运行（这是 macOS 上 `dsh` 的路径）：

```sh
DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
"$DSH" plugin --profile desktop add github:tonyzdev/dsh-language-bridge
```

想改代码时，克隆到本地并以链接方式安装，改动直接作用于这份副本：

```sh
git clone https://github.com/tonyzdev/dsh-language-bridge ~/.dsh/local-plugins/dsh-language-bridge
"$DSH" plugin --profile desktop add link:$HOME/.dsh/local-plugins/dsh-language-bridge
```

移除：在「插件」页卸载，或退出 Harness 后运行：

```sh
"$DSH" plugin --profile desktop remove dsh-language-bridge
```

</details>

## 设置

打开「插件 → 语言桥接」，保存后从下一步开始生效，不用重启。

<p align="center">
  <img src="docs/settings.gif" width="833" alt="添加规则 qwen → zh-CN：无效正则即时报错，测试模型 id 显示命中哪条规则，保存后生效">
</p>

| 字段 | 说明 |
| --- | --- |
| **翻译模式** | `自动`：输入和回答都自动翻译。`手动`：输入由输入框左侧的“翻译输入”开关控制；回答不自动翻译，点“翻译”按钮才翻译。 |
| **翻译失败时** | `发送原文`：保持原来的行为，原文照发，气泡下方显示警告。`不发送`：拒绝这一步，原文留在 Host，输入框上方出现横幅，可重试、仍然发送原文或放回输入框。 |
| **回复语言** | 默认关闭：模型按你输入的语言回答，输入是否翻译过都一样。打开后，桥接的模型会在系统提示里被要求用工作语言思考和回答，即使工具输出或文件是其他语言；手动模式下只在“翻译输入”开关打开时生效。 |
| **你的语言** | 填 `auto` 时，浏览器把界面语言上报给 Host 并保存下来；界面语言 `zh` 按 `zh-CN` 处理。 |
| **模型规则** | 可增删、上下移动。正则和语言代码在表单里即时校验，有错误时不能保存。 |
| **翻译模型** | 默认 `自动：DeepSeek Flash`，使用 DeepSeek API key 或 DeepSeek 账号。也可以从当前 Host 已配置的文本模型里选一个；选择后输入和回答都用它翻译。 |
| **测试模型 id** | 输入一个模型 id，查看会命中哪条规则、是否需要翻译。 |

输入翻译失败前会先自动重试，默认等待 0.5 秒、1.5 秒、4 秒，可用 patch 文件里的 `retryDelays` 调整。被拦下的消息只存在 Host 内存里：刷新页面横幅还在，Host 重启就没了，反正什么都没发出去。

手动模式下，输入框左侧有一个 per-session 的“翻译输入”开关：打开后，该会话之后发送的输入都会翻译，直到关闭；它不写入会话日志，刷新页面会从 Host 读回。回复按钮挂在每轮最后一条 assistant 消息上，翻译整个 Turn 的文本。

**默认规则**

| 模型 id 正则 | 工作语言 |
| --- | :---: |
| `claude` | `en` |
| `gemini` | `en` |
| `(^\|[^a-z0-9])(chat)?gpt($\|[^a-z])` | `en` |

GPT 规则带边界，匹配 `gpt-5`、`openai/gpt-4o`、`chatgpt-4o`、`gpt-oss`，不会误中 `egpt-1`、`mygpt` 这类 id。

> [!TIP]
> 设置保存在 `$DSH_HOME/storages/language-bridge.json`（`DSH_HOME` 默认为 `~/.dsh`），优先级高于 `cordis.patch.yml`。也可以在 `cordis.patch.yml` 里用 `rules`、`userLanguage`、`translationModel` 设初始值，用 `mode`（`auto` / `manual`）、`provider`（`auto` / `deepseek-official` / `deepseek-account`）、`translateInput`、`translateOutput` 调整行为。

## 工作原理

```mermaid
flowchart LR
    A([你的输入]) -- 语言检测 --> B[DeepSeek Flash / 所选模型<br/>翻译]
    B --> C[["模型<br/>工作语言 / 可选提示"]]
    C -- 语言检测 --> D[DeepSeek Flash / 所选模型<br/>翻译]
    D --> E([你看到的回答])
    classDef tr fill:#4d6bfe,stroke:#4d6bfe,color:#fff
    classDef model fill:#1f2335,stroke:#4d6bfe,color:#fff
    class B,D tr
    class C model
```

<p align="center"><sub>语言检测判断文本已经是目标语言时，跳过翻译，直接发送或显示。</sub></p>

| 文件 | 位置 | 作用 |
| --- | :---: | --- |
| `index.js` | Host | `agent/pre-step` 翻译输入；系统提示段落；`/api/language-bridge/*` 接口（回答翻译、模型列表、输入翻译开关、设置读写、上报界面语言，仅限 owner） |
| `rules.js` | 共用 | 规则匹配、语言代码校验、翻译模型校验、设置合并、系统提示文本（纯函数） |
| `translate.js` | Host | 选中模型翻译用的提示词和缓存键（纯函数） |
| `detect.js` | 共用 | 判断文本是否还需要翻译（纯函数） |
| `protect.js` | 共用 | 用占位符保护代码和链接，分块翻译 |
| `client.js` | 浏览器 | 回答原位替换和切换、手动翻译按钮、输入框“翻译输入”开关、包装用户消息并在气泡下方提供「查看发送内容 / 查看原文」和失败警告、输入框上方的拦下消息横幅、设置页 |
| `cordis.patch.yml` | 补丁 | 插入 translator 服务行和本插件行 |

<details>
<summary><b>实现细节</b></summary>

<br>

- 自动翻译走 dsh 自带的 `@deepseek-ai/dsh-experimental-translator`，优先 `deepseek-official`（API key），其次 `deepseek-account`。付费结果存在会话里，重新打开不重复收费。
- 选择自定义翻译模型后，插件直接通过 `ctx.llm` 调用该模型；译文缓存在 Host 内存中，进程重启后重新计费，不会写入会话。
- 原文存在消息的 `source.languageBridge`，模型看不到，只用于界面显示。
- 只翻译你写的消息；系统注入的上下文、子代理消息不翻译。
- 手动模式的输入开关是 Host 的 per-session 运行时状态，不写入设置文件；切换模式到自动时会清空。
- 翻译模型丢掉占位符时，改为只翻译占位符之间的文字，保证代码和链接不丢。
- 设置页用的是插件详情页的 `plugins.bundle.config` 槽位，没有用 Harness 自带的配置表单：后者需要 `schemastery`，而 `link:` 安装的本地插件解析不到这个包。

</details>

## 语言检测

`needsTranslation(text, { target, source })` 判断一段文本是否还需要翻译成 `target`，依次看：

1. **去掉非正文** — 受保护片段，以及像代码的词（`parseConfig`、`foo_bar`、`src/app.ts`、`v2`、`--flag`、缩写）。没有剩余字母就不翻译。
2. **比较文字** — 用 `Intl.Locale` 推算目标语言用的文字，不需要语言表。其他非拉丁文字占比够高就翻译。目标不是拉丁文字时，拉丁字母要占到 60% 以上才算外文，因为中日韩俄文里夹英文名词很常见。
3. **比较虚词** — 同一种文字内的语言（如西班牙语和英语）靠内置的 17 种语言虚词表区分。其他语言明显占优就翻译，目标语言明显占优就不翻译。
4. **仍无法判断** — 只有你的语言和目标用不同文字时才不翻译（日语用户输入 `run tests`），其他情况都翻译。

> [!IMPORTANT]
> 取舍是**宁可多翻译，不漏翻译**。多翻译一次只是一小笔翻译费用，而且译文和原文相同时不会替换，也不显示切换按钮；漏翻译则是模型收到错误语言的文本，而且没人发现。

代价：

- 西班牙语用户输入 `run tests` 这类没有虚词的短句，会多一次调用；
- 没有虚词表的同文字语言对（如印尼语用户、斯瓦希里语模型），每段都会调用一次；
- 只有汉字时分不清中文、日文以及简繁体，这时按需要翻译处理。

## 从 claude-zh-bridge 升级

本插件的前身是只支持中文的 `claude-zh-bridge`；没用过它可以跳过这一节。

> [!WARNING]
> 两个插件不要同时启用，否则会翻译两次。先在「插件」页卸载旧插件，或用命令行：
>
> ```sh
> DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
> "$DSH" plugin --profile desktop remove @local/claude-zh-bridge
> ```

旧会话不受影响：旧插件存在 `source.claudeZhBridge` 里的原文照常显示。翻译缓存的键包含文本片段、语言和路由，本插件保持了相同的占位符和分块方式（有单元测试保证），所以你的语言解析为 `zh-CN` 时，旧会话里已付费的译文直接复用。

## 开发

```sh
node --test test/*.test.js
```

测试覆盖规则顺序和匹配、语言检测（拉丁↔拉丁、中日韩/西里尔/阿拉伯/天城文双向、标识符混排）、受保护片段、占位符回退、自动/手动模式、输入开关、翻译模型校验与自定义翻译路由、重试退避与失败模式合并、拦下消息后的重试/放行/丢弃，以及旧字段的读取和失败警告的显示。

> [!NOTE]
> 修改 `index.js` 或 `cordis.patch.yml` 后需要重启 DeepSeek Harness；修改 `client.js` 后若界面没变化，重新安装并刷新页面。

## 已知限制

> [!CAUTION]
> **可选的工作语言提示只能提高概率，不能强制。** 测试中见过模型不遵守：翻译失败、Claude 直接收到日文时，它用日文回答；会话中途才加规则时，已有西班牙语历史的 Gemini Flash Lite 继续用西班牙语回答。回答已经是你的语言时不会再翻译。

- 能看到的思考内容取决于模型路由，可能只是摘要；看不到时无法确认模型用什么语言思考。
- 只有代码块、行内代码、链接和 `@路径` 受保护。没加反引号的命令和引文也会被翻译，比如 `printf "..."` 里的字符串。不想被翻译的内容请放进反引号。英文句子里夹的一段中文也会被翻译。
- 会话日志和模型输入里是译文（插件只能在消息写入前改写）；原文只用于界面显示。
- 自动模式的回答在一轮结束后才换成译文，生成过程中显示的是模型原文。
- `auto` 在浏览器上报界面语言之前无法判断是否同语言，这期间只靠语言检测。
- 每段未缓存的文本是一次付费请求：自动路由是 DeepSeek Flash，自定义模型则是所选模型。
- 自定义翻译模型的译文只缓存在 Host 内存里，重启后重新计费。
- 拦截模式下被留下的消息只在 Host 内存里：刷新页面横幅还在，Host 重启就没了，重试入口一并消失。另发一条翻译成功的消息也会清掉被留下的原文；想保留就先点「放回输入框」。
- 拦截模式下中途引导（steering）的消息翻译失败会拒绝它所属的步骤，正在跑的这一轮会结束；整批被拦下的消息按普通轮次重新发送。
- 手动模式的输入开关是 per-session 持久开关，不会每发一条自动关闭；切回自动模式时会清空。
- 按钮和警告文字支持中、英、日、西、法、德、俄、葡八种语言；设置页只有中英文，其他语言显示英文。
- 与官方「推理翻译」bundle 同时启用时，两者各挂一份 translator 服务，可能冲突。
- 插件包装了 Harness 的用户消息渲染器，不重写气泡布局；原文切换和失败警告显示在气泡下方。Harness 升级改动 Chat 节点接口后仍可能需要调整，但不再依赖 CSS Modules 的哈希类名。
