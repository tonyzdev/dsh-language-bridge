window.__ModuleLoader__.load({
  id: 'dsh-language-bridge',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'languageBridge';
    const BUNDLE_NAME = 'dsh-language-bridge';
    const NODE_SLOT = 'conversation.chat.node';
    const ACTION_SLOT = 'conversation.chat.assistant-actions';
    const INPUT_SLOT = 'conversation.input.left';
    const CONFIG_SLOT = 'plugins.bundle.config';

    // Bubble and toggle labels follow the UI locale; the settings page falls back to English
    // outside en and zh.
    const zh = {
      showTranslation: '显示翻译',
      showOriginal: '显示原文',
      showTranslationHint: '显示这一轮回答的译文',
      showOriginalHint: '显示模型的原始回答',
      translate: '翻译',
      translateHint: '翻译这一轮回答',
      translating: '翻译中…',
      failed: '翻译失败，点击重试',
      viewOriginal: '查看原文',
      viewSent: '查看发送内容',
      viewOriginalHint: '显示你输入的原文',
      viewSentHint: '显示实际发给模型的文本',
      inputFailed: '⚠ 翻译失败，模型收到的是未翻译的原文',
      holdFailed: '⚠ 翻译失败，消息没有发送',
      holdRetry: '重试',
      holdRetrying: '重试中…',
      holdRetryFailed: '重试失败：{error}',
      holdSendOriginal: '仍然发送原文',
      holdEdit: '放回输入框',
      'settings.intro': '为模型设置工作语言：输入先翻译成该语言再发给模型，回答翻译成你的语言显示。规则从上到下匹配，第一条命中的生效；没有命中的模型不做桥接。保存后从下一步开始生效，无需重启。',
      'settings.mode': '翻译模式',
      'settings.modeAuto': '自动：输入和回答都自动翻译',
      'settings.modeManual': '手动：输入用输入框开关，回答点按钮翻译',
      'settings.modeHint': '手动模式下，输入框左侧的“翻译输入”开关打开时才会翻译输入；回答不会自动翻译，只在点击“翻译”后翻译。',
      'settings.failure': '翻译失败时',
      'settings.failureFallback': '发送原文（模型可能用你的语言回答）',
      'settings.failureHold': '不发送，在输入框上方等待重试',
      'settings.failureHint': '翻译会先自动重试，等待时间逐次递增。选择“不发送”后，原文会留在 Host 内，直到你点重试、仍然发送原文或放回输入框。',
      'settings.workingPrompt': '要求模型用工作语言回答',
      'settings.workingPromptHint': '默认关闭：模型按你输入的语言回答，输入被翻译时也一样。打开后，桥接的模型会在系统提示里被要求用工作语言思考和回答；手动模式下只在“翻译输入”开关打开时生效。',
      'settings.userLanguage': '你的语言',
      'settings.userLanguageHint': 'BCP 47 代码（如 es、ja、zh-CN），或 auto 跟随界面语言',
      'settings.translationModel': '翻译模型',
      'settings.translationModelHint': '留空时使用 DeepSeek Flash（官方 API key 或 DeepSeek 账号）；也可以选择列表中的任意文本模型。',
      'settings.translationModelAuto': '自动：DeepSeek Flash',
      'settings.translationModelLoading': '正在读取模型列表…',
      'settings.translationModelFailed': '无法读取模型列表：{error}',
      'settings.translationModelEmpty': '没有可用的文本模型',
      'settings.translationModelRetry': '重新读取',
      'settings.translationModelMissing': '当前保存的模型不在可用列表中',
      'settings.translationModelUnavailable': '该模型当前不可用，请重新选择或刷新模型列表',
      'settings.translationModelInvalid': '无效的翻译模型',
      'settings.resolved': '当前：{name}',
      'settings.rules': '模型规则',
      'settings.match': '模型 id 正则（不区分大小写）',
      'settings.language': '工作语言',
      'settings.add': '添加规则',
      'settings.remove': '删除',
      'settings.up': '上移',
      'settings.down': '下移',
      'settings.empty': '没有规则：所有模型都不桥接',
      'settings.test': '测试模型 id',
      'settings.testNone': '没有命中规则：不桥接',
      'settings.testRule': '命中第 {n} 条：工作语言 {name}',
      'settings.testSame': '命中第 {n} 条：与你的语言相同，不翻译也不产生费用',
      'settings.save': '保存',
      'settings.discard': '放弃',
      'settings.saved': '已保存',
      'settings.saveFailed': '保存失败：{error}',
      'settings.invalidRegex': '不是有效的正则表达式',
      'settings.emptyMatch': '不能为空',
      'settings.invalidLanguage': '不是有效的 BCP 47 语言代码',
      'settings.summary': '{n} 条规则 · 你的语言：{name}',
      'settings.loadFailed': '无法读取设置',
      'inputToggle': '翻译输入',
      'inputToggleBadge': '译',
      'inputToggleOn': '本会话的输入会先翻译成工作语言',
      'inputToggleOff': '本会话的输入按原文发送',
      'inputToggleSaving': '正在保存输入翻译开关…',
      'inputToggleFailed': '开关保存失败：{error}',
    };
    const en = {
      showTranslation: 'Show translation',
      showOriginal: 'Show original',
      showTranslationHint: 'Show the translation of this turn',
      showOriginalHint: 'Show the model\'s original reply',
      translate: 'Translate',
      translateHint: 'Translate this turn',
      translating: 'Translating…',
      failed: 'Translation failed, click to retry',
      viewOriginal: 'View original',
      viewSent: 'View sent text',
      viewOriginalHint: 'Show the text you typed',
      viewSentHint: 'Show the text sent to the model',
      inputFailed: '⚠ Translation failed: the model received your original text',
      holdFailed: '⚠ Translation failed — the message was not sent',
      holdRetry: 'Retry',
      holdRetrying: 'Retrying…',
      holdRetryFailed: 'Retry failed: {error}',
      holdSendOriginal: 'Send the original anyway',
      holdEdit: 'Put back in the composer',
      'settings.intro': 'Set the language each model works in: your input is translated into it before sending, and replies are translated into your language. Rules are checked top to bottom and the first match wins; a model with no match is not bridged. Saved changes apply from the next step, with no restart.',
      'settings.mode': 'Translation mode',
      'settings.modeAuto': 'Automatic: translate input and replies',
      'settings.modeManual': 'Manual: input uses the composer switch, replies translate on demand',
      'settings.modeHint': 'In manual mode, input is translated only while the “Translate input” switch at the left of the composer is on. Replies are not translated automatically; click Translate on the reply.',
      'settings.failure': 'When input translation fails',
      'settings.failureFallback': 'Send the original text (the model may reply in your language)',
      'settings.failureHold': 'Do not send; wait for a retry above the composer',
      'settings.failureHint': 'Translation is retried automatically with increasing waits. With “Do not send”, the original text stays on the Host until you retry, send it anyway, or put it back in the composer.',
      'settings.workingPrompt': 'Ask the model to answer in the working language',
      'settings.workingPromptHint': 'Off by default: the model answers in the language of your input, translated or not. When on, bridged models get a system-prompt rule to think and answer in their working language; in manual mode it applies only while “Translate input” is on.',
      'settings.userLanguage': 'Your language',
      'settings.userLanguageHint': 'A BCP 47 code (es, ja, zh-CN), or auto to follow the UI language',
      'settings.translationModel': 'Translation model',
      'settings.translationModelHint': 'Leave empty to use DeepSeek Flash (official API key or DeepSeek account), or pick any text model from the list.',
      'settings.translationModelAuto': 'Automatic: DeepSeek Flash',
      'settings.translationModelLoading': 'Loading models…',
      'settings.translationModelFailed': 'Could not load models: {error}',
      'settings.translationModelEmpty': 'No text models are available',
      'settings.translationModelRetry': 'Reload',
      'settings.translationModelMissing': 'The saved model is not in the available list',
      'settings.translationModelUnavailable': 'That model is not available; pick another or reload the model list',
      'settings.translationModelInvalid': 'Invalid translation model',
      'settings.resolved': 'Currently: {name}',
      'settings.rules': 'Model rules',
      'settings.match': 'Model id regex (case-insensitive)',
      'settings.language': 'Working language',
      'settings.add': 'Add rule',
      'settings.remove': 'Remove',
      'settings.up': 'Move up',
      'settings.down': 'Move down',
      'settings.empty': 'No rules: no model is bridged',
      'settings.test': 'Test a model id',
      'settings.testNone': 'No rule matches: not bridged',
      'settings.testRule': 'Rule {n} matches: works in {name}',
      'settings.testSame': 'Rule {n} matches: same as your language, so no translation and no cost',
      'settings.save': 'Save',
      'settings.discard': 'Discard',
      'settings.saved': 'Saved',
      'settings.saveFailed': 'Could not save: {error}',
      'settings.invalidRegex': 'Not a valid regular expression',
      'settings.emptyMatch': 'Required',
      'settings.invalidLanguage': 'Not a valid BCP 47 language code',
      'settings.summary': '{n} rules · your language: {name}',
      'settings.loadFailed': 'Could not read settings',
      'inputToggle': 'Translate input',
      'inputToggleBadge': 'TR',
      'inputToggleOn': 'Input in this session is translated into the working language',
      'inputToggleOff': 'Input in this session is sent untranslated',
      'inputToggleSaving': 'Saving the input translation switch…',
      'inputToggleFailed': 'Could not save the switch: {error}',
    };
    const bubbleLabels = {
      ja: { showTranslation: '翻訳を表示', showOriginal: '原文を表示', showTranslationHint: 'この回答を DeepSeek の翻訳に置き換えます', showOriginalHint: 'モデルの元の回答を表示します', translating: '翻訳中…', failed: '翻訳に失敗しました。クリックで再試行', viewOriginal: '原文を表示', viewSent: '送信内容を表示', viewOriginalHint: '入力した原文を表示します', viewSentHint: 'モデルに送信したテキストを表示します', inputFailed: '⚠ 翻訳に失敗しました。モデルには原文が送信されました', holdFailed: '⚠ 翻訳に失敗しました。メッセージは送信されていません', holdRetry: '再試行', holdRetrying: '再試行中…', holdRetryFailed: '再試行に失敗しました：{error}', holdSendOriginal: '原文のまま送信', holdEdit: '入力欄に戻す' },
      es: { showTranslation: 'Ver traducción', showOriginal: 'Ver original', showTranslationHint: 'Sustituir esta respuesta por la traducción de DeepSeek', showOriginalHint: 'Mostrar la respuesta original del modelo', translating: 'Traduciendo…', failed: 'Error de traducción, haz clic para reintentar', viewOriginal: 'Ver original', viewSent: 'Ver texto enviado', viewOriginalHint: 'Mostrar el texto que escribiste', viewSentHint: 'Mostrar el texto enviado al modelo', inputFailed: '⚠ Error de traducción: el modelo recibió tu texto original', holdFailed: '⚠ Error de traducción: el mensaje no se envió', holdRetry: 'Reintentar', holdRetrying: 'Reintentando…', holdRetryFailed: 'Error al reintentar: {error}', holdSendOriginal: 'Enviar el original de todos modos', holdEdit: 'Devolver al cuadro de texto' },
      fr: { showTranslation: 'Voir la traduction', showOriginal: 'Voir l\'original', showTranslationHint: 'Remplacer cette réponse par la traduction DeepSeek', showOriginalHint: 'Afficher la réponse originale du modèle', translating: 'Traduction…', failed: 'Échec de la traduction, cliquez pour réessayer', viewOriginal: 'Voir l\'original', viewSent: 'Voir le texte envoyé', viewOriginalHint: 'Afficher le texte saisi', viewSentHint: 'Afficher le texte envoyé au modèle', inputFailed: '⚠ Échec de la traduction : le modèle a reçu votre texte original', holdFailed: '⚠ Échec de la traduction : le message n’a pas été envoyé', holdRetry: 'Réessayer', holdRetrying: 'Nouvelle tentative…', holdRetryFailed: 'Échec de la nouvelle tentative : {error}', holdSendOriginal: 'Envoyer l’original quand même', holdEdit: 'Remettre dans le champ de saisie' },
      de: { showTranslation: 'Übersetzung anzeigen', showOriginal: 'Original anzeigen', showTranslationHint: 'Diese Antwort durch die DeepSeek-Übersetzung ersetzen', showOriginalHint: 'Originalantwort des Modells anzeigen', translating: 'Wird übersetzt…', failed: 'Übersetzung fehlgeschlagen, zum Wiederholen klicken', viewOriginal: 'Original anzeigen', viewSent: 'Gesendeten Text anzeigen', viewOriginalHint: 'Deinen eingegebenen Text anzeigen', viewSentHint: 'An das Modell gesendeten Text anzeigen', inputFailed: '⚠ Übersetzung fehlgeschlagen: Das Modell hat deinen Originaltext erhalten', holdFailed: '⚠ Übersetzung fehlgeschlagen: Die Nachricht wurde nicht gesendet', holdRetry: 'Erneut versuchen', holdRetrying: 'Wird erneut versucht…', holdRetryFailed: 'Erneuter Versuch fehlgeschlagen: {error}', holdSendOriginal: 'Original trotzdem senden', holdEdit: 'Zurück ins Eingabefeld' },
      ru: { showTranslation: 'Показать перевод', showOriginal: 'Показать оригинал', showTranslationHint: 'Заменить этот ответ переводом DeepSeek', showOriginalHint: 'Показать исходный ответ модели', translating: 'Перевод…', failed: 'Ошибка перевода, нажмите, чтобы повторить', viewOriginal: 'Показать оригинал', viewSent: 'Показать отправленный текст', viewOriginalHint: 'Показать введённый вами текст', viewSentHint: 'Показать текст, отправленный модели', inputFailed: '⚠ Ошибка перевода: модель получила ваш исходный текст', holdFailed: '⚠ Ошибка перевода: сообщение не отправлено', holdRetry: 'Повторить', holdRetrying: 'Повторная попытка…', holdRetryFailed: 'Не удалось повторить: {error}', holdSendOriginal: 'Всё равно отправить оригинал', holdEdit: 'Вернуть в поле ввода' },
      pt: { showTranslation: 'Ver tradução', showOriginal: 'Ver original', showTranslationHint: 'Substituir esta resposta pela tradução do DeepSeek', showOriginalHint: 'Mostrar a resposta original do modelo', translating: 'Traduzindo…', failed: 'Falha na tradução, clique para tentar novamente', viewOriginal: 'Ver original', viewSent: 'Ver texto enviado', viewOriginalHint: 'Mostrar o texto que você digitou', viewSentHint: 'Mostrar o texto enviado ao modelo', inputFailed: '⚠ Falha na tradução: o modelo recebeu seu texto original', holdFailed: '⚠ Falha na tradução: a mensagem não foi enviada', holdRetry: 'Tentar novamente', holdRetrying: 'Tentando novamente…', holdRetryFailed: 'Falha ao tentar novamente: {error}', holdSendOriginal: 'Enviar o original mesmo assim', holdEdit: 'Devolver à caixa de texto' },
    };
    const settingsLabels = Object.fromEntries(Object.entries(en).filter(([key]) => key.startsWith('settings.')));

    // ---- Settings shared with the Host ------------------------------------------------
    // Mirrors rules.js for display decisions only; the Host validates and decides.
    const api = (path) => new URL(`api/language-bridge/${path}`, document.baseURI);
    const postJson = (path, value) => fetch(api(path), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(value),
    });
    let settings;
    let compiled = [];
    let modelCatalog;
    let modelCatalogError;
    let modelCatalogLoading = false;
    const views = new Map();
    function adoptSettings(value) {
      const modeChanged = settings?.mode !== value.mode;
      settings = value;
      compiled = value.rules.map((rule) => ({ pattern: new RegExp(rule.match, 'i'), language: rule.language }));
      if (modeChanged) views.clear();
      notify();
    }
    const refreshModels = () => {
      if (modelCatalogLoading) return Promise.resolve();
      modelCatalogLoading = true;
      modelCatalogError = undefined;
      return fetch(api('models'), { credentials: 'same-origin' })
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
        .then((value) => {
          modelCatalog = Array.isArray(value.models) ? value.models : [];
          modelCatalogError = undefined;
        })
        .catch((error) => {
          modelCatalog = undefined;
          modelCatalogError = error.message;
        })
        .finally(() => {
          modelCatalogLoading = false;
          notify();
        });
    };
    // Another tab or a restart can change settings; the Host stays authoritative.
    const refreshSettings = () => fetch(api('settings'), { credentials: 'same-origin' })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then(adoptSettings)
      .catch(() => {});
    const sameLanguage = (a, b) => {
      try {
        const left = new Intl.Locale(a).maximize();
        const right = new Intl.Locale(b).maximize();
        return left.language === right.language && left.script === right.script;
      } catch {
        return false;
      }
    };
    const canonicalLanguage = (tag) => {
      try {
        const canonical = Intl.getCanonicalLocales(tag.trim())[0];
        return /^[a-z]{2,3}(-|$)/.test(canonical) ? canonical : undefined;
      } catch {
        return undefined;
      }
    };
    const languageName = (tag, locale) => {
      try {
        return new Intl.DisplayNames([locale, 'en'], { type: 'language' }).of(tag) ?? tag;
      } catch {
        return tag;
      }
    };
    const bridgedByRules = (model) => {
      const rule = compiled.find(({ pattern }) => pattern.test(model));
      if (rule === undefined) return false;
      const user = settings.resolvedUserLanguage;
      return user === null || !sameLanguage(user, rule.language);
    };

    // ---- Shared page-lifetime state ---------------------------------------------------
    // blocks: `${language}\0${sessionId}\0${text}` -> { status: 'pending'|'ready'|'skipped'|'failed', text? }
    // views:  `${sessionId}:${turn}` -> 'translated' | 'original' (absent = 'translated', the default view)
    const blocks = new Map();
    const listeners = new Set();
    let version = 0;
    const notify = () => {
      version += 1;
      for (const listener of listeners) listener();
    };
    const subscribe = (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    const useVersion = () => React.useSyncExternalStore(subscribe, () => version);

    // Keyed by language so changing it in settings asks again instead of showing the old one.
    const blockKey = (sessionId, text) => `${settings?.resolvedUserLanguage ?? ''}\u0000${sessionId}\u0000${text}`;
    const viewOf = (sessionId, turn, fallback = 'translated') => views.get(`${sessionId}:${turn}`) ?? fallback;
    function setView(sessionId, turn, view) {
      views.set(`${sessionId}:${turn}`, view);
      notify();
    }

    /** Start (once) the translation of one Assistant text block into the user's language. */
    function ensure(sessionId, text, models) {
      const key = blockKey(sessionId, text);
      const current = blocks.get(key);
      if (current !== undefined && current.status !== 'failed') return;
      blocks.set(key, { status: 'pending' });
      postJson('translate', { sessionId, text, models }).then(async (response) => {
        const value = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(value.error || `HTTP ${response.status}`);
        blocks.set(key, typeof value.text === 'string' ? { status: 'ready', text: value.text } : { status: 'skipped' });
      }).catch((error) => {
        console.warn('language-bridge: reply translation failed', error.message);
        blocks.set(key, { status: 'failed', error: error.message });
      }).finally(notify);
    }
    function retryFailed(sessionId, texts, models) {
      for (const text of texts) {
        if (blocks.get(blockKey(sessionId, text))?.status === 'failed') ensure(sessionId, text, models);
      }
      notify();
    }

    const isText = (block) => block.kind === 'text' && typeof block.text === 'string' && block.text.trim() !== '';
    const modelsOf = (tail) => {
      const routes = tail && tail.tokenUsage && tail.tokenUsage.routes;
      return Array.isArray(routes) ? routes.map((route) => route.model) : null;
    };
    // Unknown attribution lets the Host decide from the Session's model.
    const maybeBridged = (models) => settings !== undefined && (models === null || models.some(bridgedByRules));

    // ---- Assistant reply: the shipped renderer with translated text in place ---------------
    function createAssistantNodeView(ctx) {
      function shippedRenderer(self) {
        let best;
        for (const entry of ctx.slots.entries(NODE_SLOT)) {
          if (entry.options.key !== 'assistant-step' || entry.component === self) continue;
          if (best === undefined || (entry.options.priority ?? 0) < (best.options.priority ?? 0)) best = entry;
        }
        return best;
      }
      function BridgeAssistantNodeView(props) {
        const { node, sessionId, useTurnData } = props;
        const data = node.data;
        const turn = node.location && (node.location.kind === 'turn' || node.location.kind === 'step') ? node.location.turn : undefined;
        const turnNo = turn && turn.turn;
        const closed = turn !== undefined && turn.status === 'closed' && data.status === 'settled';
        const tail = typeof useTurnData === 'function' ? useTurnData('turn-tail') : undefined;
        const models = modelsOf(tail);
        const active = closed && typeof sessionId === 'string' && maybeBridged(models);
        const manual = settings?.mode === 'manual';
        const outputEnabled = settings?.translateOutput !== false;
        const tick = useVersion();
        const view = active ? viewOf(sessionId, turnNo, manual ? 'original' : 'translated') : 'original';
        const language = settings?.resolvedUserLanguage;
        const modelsKey = JSON.stringify(models);

        React.useEffect(() => {
          // Manual mode starts translations only from the reply button.
          if (!outputEnabled || manual || !active || view !== 'translated') return;
          for (const block of data.blocks) if (isText(block)) ensure(sessionId, block.text, models);
        }, [manual, outputEnabled, active, view, sessionId, data.blocks, modelsKey, language]);

        const shown = React.useMemo(() => {
          if (view !== 'translated') return node;
          let changed = false;
          const replaced = data.blocks.map((block) => {
            if (!isText(block)) return block;
            const cached = blocks.get(blockKey(sessionId, block.text));
            if (cached === undefined || cached.status !== 'ready') return block;
            changed = true;
            return { ...block, text: cached.text };
          });
          return changed ? { ...node, data: { ...data, blocks: replaced } } : node;
        }, [node, view, sessionId, tick]);

        const shipped = shippedRenderer(BridgeAssistantNodeView);
        if (shipped === undefined) return null;
        return h(shipped.component, { ...props, node: shown });
      }
      return { component: BridgeAssistantNodeView, shippedRenderer };
    }

    // ---- Toggle in the reply's action row (next to Copy) ----------------------------------
    /** Stable string selector: the Turn closed by one assistant message, its texts and models. */
    function turnOfMessage(snapshot, messageId) {
      const order = snapshot.timeline.turnOrder;
      for (let index = order.length - 1; index >= 0; index--) {
        const turnNo = order[index];
        const keys = snapshot.locations.getTurn(turnNo);
        let tail;
        const texts = [];
        for (const key of keys) {
          const node = snapshot.nodes.get(key);
          if (node === undefined) continue;
          if (node.kind === 'turn-tail') tail = node.data;
          else if (node.kind === 'assistant-step') for (const block of node.data.blocks) if (isText(block)) texts.push(block.text);
        }
        const finalNode = tail && tail.closing && tail.closing.finalNode;
        if (finalNode && finalNode.messageId === messageId) return JSON.stringify({ turn: turnNo, texts, models: modelsOf(tail) });
      }
      return 'null';
    }

    const textButton = {
      boxSizing: 'border-box',
      width: 'auto',
      height: 24,
      padding: '0 8px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: 'none',
      borderRadius: 'var(--dsw-radius-sm)',
      background: 'transparent',
      color: 'inherit',
      cursor: 'pointer',
      font: 'inherit',
      fontSize: 12,
      whiteSpace: 'nowrap',
    };
    const userWrapperStyle = { display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 };
    const userControlRowStyle = { display: 'flex', alignItems: 'center', gap: 6, height: 24 };
    const WARNING_COLOR = '#d97706';

    function ReplyLanguageToggle(props) {
      const { messageId, sessionId, useChat, t } = props;
      const source = useChat((snapshot) => turnOfMessage(snapshot, messageId));
      const info = React.useMemo(() => JSON.parse(source), [source]);
      useVersion();
      if (info === null || typeof sessionId !== 'string' || info.texts.length === 0
        || !maybeBridged(info.models) || settings?.translateOutput === false) return null;
      const entries = info.texts.map((text) => blocks.get(blockKey(sessionId, text)));
      const states = entries.map((entry) => entry?.status);
      // Every block skipped (already translated, or the Host says this model is not bridged): nothing to switch.
      if (states.every((status) => status === 'skipped')) return null;
      const manual = settings?.mode === 'manual';
      const view = viewOf(sessionId, info.turn, manual ? 'original' : 'translated');
      const pending = states.some((status) => status === 'pending');
      const failed = !pending && states.some((status) => status === 'failed');
      const ready = states.some((status) => status === 'ready');
      let action;
      if (pending) action = 'pending';
      else if (failed) action = 'failed';
      else if (ready) action = view === 'translated' ? 'showOriginal' : 'showTranslation';
      else if (!manual && view === 'translated') action = 'pending';
      else action = 'translate';
      const label = action === 'translate' ? t('translate')
        : action === 'pending' ? t('translating')
          : action === 'failed' ? t('failed')
            : action === 'showOriginal' ? t('showOriginal')
              : t('showTranslation');
      const failure = entries.find((entry) => entry?.status === 'failed')?.error;
      const title = action === 'translate' ? t('translateHint')
        : action === 'pending' ? t('translating')
          : action === 'failed' ? failure ?? t('failed')
            : action === 'showOriginal' ? t('showOriginalHint')
              : t('showTranslationHint');
      return h('button', {
        type: 'button',
        style: { ...textButton, opacity: pending ? 0.6 : undefined, color: failed ? WARNING_COLOR : undefined },
        disabled: pending,
        title,
        'aria-pressed': action === 'showOriginal',
        'data-language-bridge-reply': action === 'translate' ? 'missing' : action,
        'data-language-bridge-reply-error': failure,
        onClick: () => {
          if (action === 'failed') {
            setView(sessionId, info.turn, 'translated');
            retryFailed(sessionId, info.texts, info.models);
          } else if (action === 'translate') {
            setView(sessionId, info.turn, 'translated');
            for (const text of info.texts) ensure(sessionId, text, info.models);
          } else if (action === 'showOriginal') {
            setView(sessionId, info.turn, 'original');
          } else if (action === 'showTranslation') {
            setView(sessionId, info.turn, 'translated');
          }
        },
      }, label);
    }

    // ---- User bubble with an original/sent-text toggle -----------------------------
    // Wrap, do not reimplement, the shipped user/steering renderer. It keeps the
    // shipped row, right alignment, clock and copy control; the plugin adds only
    // its own row below the bubble. This deliberately reads no ui-chat CSS-module
    // class name, which is a build artifact and changes between releases.
    // Sessions from the Chinese-only bridge stored their originals under `claudeZhBridge`.
    const bridgeRecord = (source) => source && (source.languageBridge || source.claudeZhBridge);
    const bridgeWarnings = (source) => {
      const warnings = bridgeRecord(source)?.warnings;
      return Array.isArray(warnings) ? warnings : [];
    };

    function originalContent(content, source) {
      const record = bridgeRecord(source);
      if (!record || !Array.isArray(record.originals) || record.originals.length === 0) return undefined;
      const replaced = content.slice();
      for (const { index, text } of record.originals) {
        const block = replaced[index];
        if (block && block.type === 'text' && typeof text === 'string') replaced[index] = { ...block, text };
      }
      return replaced;
    }

    const noUserSource = () => null;

    function createUserNodeView(ctx, bridgeT) {
      function shippedRenderer(self, key) {
        let best;
        for (const entry of ctx.slots.entries(NODE_SLOT)) {
          if (entry.options.key !== key || entry.component === self) continue;
          if (best === undefined || (entry.options.priority ?? 0) < (best.options.priority ?? 0)) best = entry;
        }
        return best;
      }
      return function BridgeUserNodeView(props) {
        const { node } = props;
        const data = node.data;
        const original = React.useMemo(() => originalContent(data.content, data.source), [data.content, data.source]);
        const [showOriginal, setShowOriginal] = React.useState(true);
        const content = original !== undefined && showOriginal ? original : data.content;
        const shownNode = content === data.content ? node : { ...node, data: { ...data, content } };
        const shipped = shippedRenderer(BridgeUserNodeView, node.kind);
        if (shipped === undefined) return null;
        const warned = bridgeWarnings(data.source).length > 0;
        return h('div', {
          style: userWrapperStyle,
          'data-language-bridge-original': original === undefined ? undefined : String(showOriginal),
        },
        h(shipped.component, { ...props, node: shownNode, renderSlotChain: props.renderSlotChain ?? noUserSource }),
        warned && h('div', {
          role: 'status',
          'data-language-bridge-warning': 'input',
          style: { fontSize: 12, color: WARNING_COLOR, textAlign: 'right', marginTop: 4 },
        }, bridgeT('inputFailed')),
        original !== undefined && h('div', { style: userControlRowStyle },
          h('button', {
            type: 'button',
            style: textButton,
            title: bridgeT(showOriginal ? 'viewSentHint' : 'viewOriginalHint'),
            'aria-pressed': showOriginal,
            onClick: () => setShowOriginal((value) => !value),
          }, bridgeT(showOriginal ? 'viewSent' : 'viewOriginal'))));
      };
    }

    // ---- Persistent input translation switch in the composer -----------------------
    function InputTranslationToggle({ sessionId, t }) {
      useVersion();
      const [on, setOn] = React.useState(false);
      const [status, setStatus] = React.useState('loading');
      const [error, setError] = React.useState(undefined);
      const manual = settings?.mode === 'manual' && settings?.translateInput !== false;
      React.useEffect(() => {
        if (!manual || typeof sessionId !== 'string') return undefined;
        let alive = true;
        setOn(false);
        setStatus('loading');
        setError(undefined);
        fetch(api(`input-intent?sessionId=${encodeURIComponent(sessionId)}`), { credentials: 'same-origin' })
          .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
          .then((value) => {
            if (!alive) return;
            setOn(value.translate === true);
            setStatus('ready');
          })
          .catch((reason) => {
            if (!alive) return;
            setStatus('error');
            setError(reason.message);
          });
        return () => { alive = false; };
      }, [manual, sessionId]);
      if (!manual || typeof sessionId !== 'string') return null;
      const busy = status === 'loading' || status === 'saving';
      const change = () => {
        if (busy) return;
        const next = !on;
        setOn(next);
        setStatus('saving');
        setError(undefined);
        postJson('input-intent', { sessionId, translate: next }).then(async (response) => {
          const value = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(value.error || `HTTP ${response.status}`);
          setOn(value.translate === true);
          setStatus('ready');
        }).catch((reason) => {
          setOn(!next);
          setStatus('error');
          setError(reason.message);
        });
      };
      const title = error !== undefined
        ? t('inputToggleFailed', { error })
        : status === 'loading' || status === 'saving'
          ? t('inputToggleSaving')
          : on
            ? t('inputToggleOn')
            : t('inputToggleOff');
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': on,
        'aria-label': t('inputToggle'),
        title,
        'data-language-bridge-input-toggle': on ? 'on' : 'off',
        disabled: busy,
        style: {
          ...textButton,
          height: 24,
          padding: '0 7px',
          borderRadius: 999,
          border: `1px solid ${on ? 'rgba(109, 139, 255, 0.6)' : 'rgba(128, 128, 128, 0.4)'}`,
          background: on ? 'rgba(77, 107, 254, 0.16)' : 'transparent',
          color: on ? '#6d8bff' : 'inherit',
          opacity: busy ? 0.6 : 1,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
        },
        onClick: change,
      }, t('inputToggleBadge'), h('span', {
        'aria-hidden': true,
        style: {
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: on ? '#4d6bfe' : 'currentColor',
          opacity: on ? 1 : 0.45,
        },
      }));
    }

    // ---- Settings on the plugin's own page ------------------------------------------
    const fieldStyle = { width: '100%', boxSizing: 'border-box', padding: '4px 8px', borderRadius: 6, border: '1px solid rgba(128, 128, 128, 0.45)', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 13 };
    const hintStyle = { fontSize: 12, opacity: 0.7, margin: '4px 0 0' };
    const errorStyle = { fontSize: 12, color: WARNING_COLOR, margin: '4px 0 0' };
    const buttonStyle = { padding: '2px 10px', borderRadius: 6, border: '1px solid rgba(128, 128, 128, 0.45)', background: 'transparent', color: 'inherit', font: 'inherit', fontSize: 12, cursor: 'pointer' };

    function draftErrors(draft) {
      const rows = draft.rules.map((rule) => {
        const errors = {};
        if (rule.match.trim() === '') errors.match = 'settings.emptyMatch';
        else {
          try {
            new RegExp(rule.match, 'i');
          } catch {
            errors.match = 'settings.invalidRegex';
          }
        }
        if (canonicalLanguage(rule.language) === undefined) errors.language = 'settings.invalidLanguage';
        return errors;
      });
      const user = draft.userLanguage.trim();
      const userError = user.toLowerCase() === 'auto' || canonicalLanguage(user) !== undefined ? undefined : 'settings.invalidLanguage';
      return { rows, userError, any: userError !== undefined || rows.some((row) => Object.keys(row).length > 0) };
    }
    const nextRowId = (() => {
      let id = 0;
      return () => ++id;
    })();
    const draftOf = (value) => ({
      mode: value.mode ?? 'auto',
      onTranslationFailure: value.onTranslationFailure ?? 'fallback',
      workingLanguagePrompt: value.workingLanguagePrompt === true,
      userLanguage: value.userLanguage,
      translationModel: value.translationModel ?? null,
      rules: value.rules.map((rule) => ({ ...rule, id: nextRowId() })),
    });
    const selectedModelKey = (selection) => (selection === null || selection === undefined ? '' : JSON.stringify([selection.provider, selection.model]));
    const parseModelKey = (value) => {
      if (value === '') return null;
      try {
        const [provider, model] = JSON.parse(value);
        return typeof provider === 'string' && typeof model === 'string' ? { provider, model } : null;
      } catch {
        return null;
      }
    };
    const modelLabel = (model) => (model.name === model.model ? model.name : `${model.name} (${model.model})`);
    const modelGroups = (models) => {
      const groups = [];
      const byProvider = new Map();
      for (const model of models) {
        let group = byProvider.get(model.provider);
        if (group === undefined) {
          group = { provider: model.provider, providerName: model.providerName ?? model.provider, models: [] };
          byProvider.set(model.provider, group);
          groups.push(group);
        }
        if (!group.models.some((entry) => entry.model === model.model)) group.models.push(model);
      }
      return groups;
    };

    function testResult(draft, model, t, locale) {
      const rows = draft.rules;
      for (let index = 0; index < rows.length; index++) {
        let pattern;
        try {
          pattern = new RegExp(rows[index].match, 'i');
        } catch {
          continue;
        }
        if (!pattern.test(model)) continue;
        const user = draft.userLanguage.trim().toLowerCase() === 'auto' ? settings?.resolvedUserLanguage : draft.userLanguage;
        if (user && sameLanguage(user, rows[index].language)) return t('settings.testSame', { n: index + 1 });
        return t('settings.testRule', { n: index + 1, name: languageName(rows[index].language, locale) });
      }
      return t('settings.testNone');
    }

    // ---- Held message banner above the composer ---------------------------------------
    // Hold mode parks a failed prompt on the Host; this banner is the only place
    // the user can retry, send the original, or take the text back.
    function HoldBanner({ sessionId, t, inputActions }) {
      const [hold, setHold] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(undefined);
      React.useEffect(() => {
        if (typeof sessionId !== 'string' || sessionId === '') return undefined;
        let alive = true;
        const refresh = () => {
          if (document.visibilityState === 'hidden') return;
          fetch(api(`hold?sessionId=${encodeURIComponent(sessionId)}`), { credentials: 'same-origin' })
            .then((response) => (response.ok ? response.json() : { hold: null }))
            .then((value) => {
              if (alive) setHold(value.hold ?? null);
            })
            .catch(() => {});
        };
        refresh();
        const timer = setInterval(refresh, 2000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [sessionId]);
      if (hold === null || typeof sessionId !== 'string') return null;
      const resend = (body, done) => {
        setBusy(true);
        setError(undefined);
        postJson('hold/resend', body).then(async (response) => {
          const value = await response.json().catch(() => ({}));
          if (response.ok) {
            done();
            return;
          }
          if (value.hold !== undefined) setHold(value.hold);
          throw new Error(value.error || value.hold?.error?.message || `HTTP ${response.status}`);
        }).catch((reason) => setError(reason.message)).finally(() => setBusy(false));
      };
      const retry = () => resend({ sessionId }, () => setHold(null));
      const sendOriginal = () => resend({ sessionId, sendOriginal: true }, () => setHold(null));
      const edit = () => {
        inputActions?.setDraft(hold.text);
        postJson('hold/release', { sessionId }).then(() => setHold(null)).catch(() => setHold(null));
      };
      return h('div', {
        role: 'status',
        'data-language-bridge-hold': '',
        style: { width: '100%', boxSizing: 'border-box', padding: '8px 10px', marginBottom: 6, border: `1px solid ${WARNING_COLOR}`, borderRadius: 8, background: 'rgba(217, 119, 6, 0.08)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 },
      },
      h('div', { style: { color: WARNING_COLOR } }, t('holdFailed')),
      hold.text ? h('div', {
        style: { opacity: 0.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 72, overflow: 'hidden' },
      }, hold.text.length > 180 ? `${hold.text.slice(0, 180)}…` : hold.text) : null,
      hold.error?.message ? h('div', { style: { opacity: 0.75, wordBreak: 'break-word' } }, hold.error.message) : null,
      error !== undefined
        ? h('div', { role: 'alert', style: { color: WARNING_COLOR, wordBreak: 'break-word' } }, t('holdRetryFailed', { error }))
        : null,
      h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
        h('button', { type: 'button', style: buttonStyle, disabled: busy, 'data-language-bridge-hold-action': 'retry', onClick: retry }, busy ? t('holdRetrying') : t('holdRetry')),
        h('button', { type: 'button', style: buttonStyle, disabled: busy, 'data-language-bridge-hold-action': 'original', onClick: sendOriginal }, t('holdSendOriginal')),
        h('button', { type: 'button', style: buttonStyle, disabled: busy, 'data-language-bridge-hold-action': 'edit', onClick: edit }, t('holdEdit'))));
    }

    function createSettingsView(ctx) {
      const useLocale = () => React.useSyncExternalStore((listener) => ctx.locale.subscribe(listener), () => ctx.locale.getSnapshot().active);
      return function BridgeSettings(props) {
        const t = ctx.locale.bind(NS);
        const locale = useLocale();
        useVersion();
        React.useEffect(() => {
          if (props.view !== 'summary') {
            refreshSettings();
            if (modelCatalog === undefined) refreshModels();
          }
        }, [props.view]);
        if (settings === undefined) return props.view === 'summary' ? null : h('p', { style: hintStyle }, t('settings.loadFailed'));
        const shownLanguage = settings.resolvedUserLanguage ? languageName(settings.resolvedUserLanguage, locale) : settings.userLanguage;
        if (props.view === 'summary') return h('span', null, t('settings.summary', { n: settings.rules.length, name: shownLanguage }));
        return h(SettingsForm, {
          t,
          locale,
          models: modelCatalog,
          modelsError: modelCatalogError,
          refreshModels,
        });
      };
    }

    function SettingsForm({ t, locale, models, modelsError, refreshModels }) {
      const [draft, setDraft] = React.useState(() => draftOf(settings));
      const [status, setStatus] = React.useState(null);
      const [saving, setSaving] = React.useState(false);
      const [probe, setProbe] = React.useState('');
      const errors = draftErrors(draft);
      const accepted = JSON.stringify({
        mode: settings.mode ?? 'auto',
        onTranslationFailure: settings.onTranslationFailure ?? 'fallback',
        workingLanguagePrompt: settings.workingLanguagePrompt === true,
        userLanguage: settings.userLanguage,
        translationModel: settings.translationModel ?? null,
        rules: settings.rules,
      });
      const current = () => JSON.stringify({
        mode: draft.mode,
        onTranslationFailure: draft.onTranslationFailure,
        workingLanguagePrompt: draft.workingLanguagePrompt === true,
        userLanguage: draft.userLanguage,
        translationModel: draft.translationModel ?? null,
        rules: draft.rules.map(({ match, language }) => ({ match, language })),
      });
      const base = React.useRef(accepted);
      React.useEffect(() => {
        if (base.current === accepted) return;
        const untouched = base.current === current();
        base.current = accepted;
        if (untouched) setDraft(draftOf(settings));
      }, [accepted]);
      const clean = accepted === current();
      const edit = (rules) => {
        setStatus(null);
        setDraft({ ...draft, rules });
      };
      const patchRow = (index, patch) => edit(draft.rules.map((rule, at) => (at === index ? { ...rule, ...patch } : rule)));
      const moveRow = (index, by) => {
        const rules = draft.rules.slice();
        const [row] = rules.splice(index, 1);
        rules.splice(index + by, 0, row);
        edit(rules);
      };
      const save = () => {
        setSaving(true);
        setStatus(null);
        const body = {
          mode: draft.mode,
          onTranslationFailure: draft.onTranslationFailure,
          workingLanguagePrompt: draft.workingLanguagePrompt === true,
          userLanguage: draft.userLanguage.trim(),
          translationModel: draft.translationModel ?? null,
          rules: draft.rules.map(({ match, language }) => ({ match: match.trim(), language: language.trim() })),
        };
        postJson('settings', body).then(async (response) => {
          const value = await response.json().catch(() => ({}));
          if (!response.ok) {
            const modelError = Array.isArray(value.errors) ? value.errors.find((entry) => entry.field === 'translationModel') : undefined;
            const detail = modelError?.code === 'model-unavailable'
              ? t('settings.translationModelUnavailable')
              : modelError?.code === 'invalid-model'
                ? t('settings.translationModelInvalid')
                : value.error || (value.errors ? JSON.stringify(value.errors) : `HTTP ${response.status}`);
            throw new Error(detail);
          }
          adoptSettings(value);
          setDraft(draftOf(value));
          setStatus({ ok: true, text: t('settings.saved') });
        }).catch((error) => {
          setStatus({ ok: false, text: t('settings.saveFailed', { error: error.message }) });
        }).finally(() => setSaving(false));
      };
      const label = (text) => h('div', { style: { fontSize: 12, opacity: 0.7, marginBottom: 2 } }, text);
      const userLanguage = draft.userLanguage.trim();
      const resolved = userLanguage.toLowerCase() === 'auto' ? settings.resolvedUserLanguage : canonicalLanguage(userLanguage);
      const availableModels = Array.isArray(models) ? models : [];
      const groups = modelGroups(availableModels);
      const selectedKey = selectedModelKey(draft.translationModel);
      const selectedAvailable = draft.translationModel === null
        || availableModels.some((entry) => entry.provider === draft.translationModel.provider && entry.model === draft.translationModel.model);
      const missingModel = draft.translationModel !== null && !selectedAvailable;
      return h('div', { 'data-language-bridge-settings': '', style: { display: 'flex', flexDirection: 'column', gap: 16, fontSize: 13 } },
        h('p', { style: { margin: 0, opacity: 0.8 } }, t('settings.intro')),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.mode')),
          h('select', {
            'data-language-bridge-field': 'mode',
            'aria-label': t('settings.mode'),
            style: { ...fieldStyle, maxWidth: 420 },
            value: draft.mode,
            onChange: (event) => {
              setStatus(null);
              setDraft({ ...draft, mode: event.target.value });
            },
          },
          h('option', { value: 'auto' }, t('settings.modeAuto')),
          h('option', { value: 'manual' }, t('settings.modeManual'))),
          h('p', { style: hintStyle }, t('settings.modeHint'))),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.failure')),
          h('select', {
            'data-language-bridge-field': 'onTranslationFailure',
            'aria-label': t('settings.failure'),
            style: { ...fieldStyle, maxWidth: 420 },
            value: draft.onTranslationFailure,
            onChange: (event) => {
              setStatus(null);
              setDraft({ ...draft, onTranslationFailure: event.target.value });
            },
          },
          h('option', { value: 'fallback' }, t('settings.failureFallback')),
          h('option', { value: 'hold' }, t('settings.failureHold'))),
          h('p', { style: hintStyle }, t('settings.failureHint'))),
        h('section', null,
          h('label', { style: { display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 } },
            h('input', {
              type: 'checkbox',
              'data-language-bridge-field': 'workingLanguagePrompt',
              checked: draft.workingLanguagePrompt === true,
              onChange: (event) => {
                setStatus(null);
                setDraft({ ...draft, workingLanguagePrompt: event.target.checked });
              },
            }),
            h('span', null, t('settings.workingPrompt'))),
          h('p', { style: hintStyle }, t('settings.workingPromptHint'))),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.userLanguage')),
          h('input', {
            'data-language-bridge-field': 'userLanguage',
            'aria-label': t('settings.userLanguage'),
            'aria-invalid': errors.userError !== undefined || undefined,
            style: { ...fieldStyle, maxWidth: 200 },
            value: draft.userLanguage,
            onChange: (event) => {
              setStatus(null);
              setDraft({ ...draft, userLanguage: event.target.value });
            },
          }),
          errors.userError
            ? h('p', { style: errorStyle }, t(errors.userError))
            : h('p', { style: hintStyle }, `${t('settings.userLanguageHint')}${resolved ? ` · ${t('settings.resolved', { name: languageName(resolved, locale) })}` : ''}`)),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.translationModel')),
          h('select', {
            'data-language-bridge-field': 'translationModel',
            'aria-label': t('settings.translationModel'),
            style: { ...fieldStyle, maxWidth: 480 },
            value: selectedKey,
            onChange: (event) => {
              setStatus(null);
              setDraft({ ...draft, translationModel: parseModelKey(event.target.value) });
            },
          },
          h('option', { value: '' }, t('settings.translationModelAuto')),
          missingModel && h('option', { value: selectedKey, disabled: Array.isArray(models) }, `${Array.isArray(models) ? `${t('settings.translationModelMissing')} — ` : ''}${draft.translationModel.provider} / ${draft.translationModel.model}`),
          groups.map((group) => h('optgroup', { key: group.provider, label: group.providerName },
            group.models.map((model) => h('option', {
              key: model.model,
              value: selectedModelKey({ provider: model.provider, model: model.model }),
            }, modelLabel(model)))))),
          modelsError
            ? h('p', { style: errorStyle },
              t('settings.translationModelFailed', { error: modelsError }),
              ' ',
              h('button', {
                type: 'button',
                style: buttonStyle,
                onClick: refreshModels,
              }, t('settings.translationModelRetry')))
            : models === undefined
              ? h('p', { style: hintStyle }, t('settings.translationModelLoading'))
              : availableModels.length === 0
                ? h('p', { style: hintStyle }, t('settings.translationModelEmpty'))
                : null,
          h('p', { style: hintStyle }, t('settings.translationModelHint'))),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.rules')),
          draft.rules.length === 0 && h('p', { style: hintStyle }, t('settings.empty')),
          draft.rules.map((rule, index) => h('div', {
            key: rule.id,
            'data-language-bridge-rule': index,
            style: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 120px auto', gap: 8, alignItems: 'start', marginBottom: 8 },
          },
          h('div', null,
            index === 0 && label(t('settings.match')),
            h('input', {
              'aria-label': t('settings.match'),
              'aria-invalid': errors.rows[index].match !== undefined || undefined,
              'data-language-bridge-field': 'match',
              style: { ...fieldStyle, fontFamily: 'ui-monospace, monospace' },
              value: rule.match,
              onChange: (event) => patchRow(index, { match: event.target.value }),
            }),
            errors.rows[index].match && h('p', { style: errorStyle }, t(errors.rows[index].match))),
          h('div', null,
            index === 0 && label(t('settings.language')),
            h('input', {
              'aria-label': t('settings.language'),
              'aria-invalid': errors.rows[index].language !== undefined || undefined,
              'data-language-bridge-field': 'language',
              style: fieldStyle,
              value: rule.language,
              onChange: (event) => patchRow(index, { language: event.target.value }),
            }),
            errors.rows[index].language && h('p', { style: errorStyle }, t(errors.rows[index].language))),
          h('div', { style: { display: 'flex', gap: 4, marginTop: index === 0 ? 18 : 0 } },
            h('button', { type: 'button', style: buttonStyle, disabled: index === 0, title: t('settings.up'), 'aria-label': t('settings.up'), onClick: () => moveRow(index, -1) }, '↑'),
            h('button', { type: 'button', style: buttonStyle, disabled: index === draft.rules.length - 1, title: t('settings.down'), 'aria-label': t('settings.down'), onClick: () => moveRow(index, 1) }, '↓'),
            h('button', { type: 'button', style: buttonStyle, title: t('settings.remove'), 'aria-label': t('settings.remove'), onClick: () => edit(draft.rules.filter((_, at) => at !== index)) }, '×')))),
          h('button', {
            type: 'button',
            style: buttonStyle,
            'data-language-bridge-action': 'add',
            onClick: () => edit([...draft.rules, { id: nextRowId(), match: '', language: 'en' }]),
          }, t('settings.add'))),
        h('section', null,
          h('h4', { style: { margin: '0 0 6px', fontSize: 13 } }, t('settings.test')),
          h('input', {
            'aria-label': t('settings.test'),
            'data-language-bridge-field': 'probe',
            style: { ...fieldStyle, maxWidth: 360, fontFamily: 'ui-monospace, monospace' },
            placeholder: 'claude/claude-opus-5-5',
            value: probe,
            onChange: (event) => setProbe(event.target.value),
          }),
          probe.trim() !== '' && h('p', { style: hintStyle, 'data-language-bridge-probe': '' }, testResult(draft, probe.trim(), t, locale))),
        h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
          h('button', { type: 'button', style: buttonStyle, 'data-language-bridge-action': 'save', disabled: clean || errors.any || saving, onClick: save }, t('settings.save')),
          h('button', {
            type: 'button',
            style: buttonStyle,
            disabled: clean || saving,
            onClick: () => {
              setStatus(null);
              setDraft(draftOf(settings));
            },
          }, t('settings.discard')),
          status && h('span', { role: 'status', style: status.ok ? hintStyle : errorStyle }, status.text)));
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh));
        ctx.effect(() => ctx.locale.register(NS, 'en', en));
        for (const [locale, labels] of Object.entries(bubbleLabels)) {
          ctx.effect(() => ctx.locale.register(NS, locale, { ...settingsLabels, ...labels }));
        }
        // The Host follows the UI locale for `auto`; report it now and whenever it changes.
        let reported;
        const reportLocale = () => {
          const locale = ctx.locale.getSnapshot().active;
          if (locale === reported) return;
          reported = locale;
          postJson('locale', { locale })
            .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`HTTP ${response.status}`))))
            .then(adoptSettings)
            .catch(() => {
              reported = undefined;
            });
        };
        ctx.effect(() => ctx.locale.subscribe(reportLocale));
        refreshSettings().finally(reportLocale);
        const onVisible = () => {
          if (document.visibilityState === 'visible') refreshSettings();
        };
        document.addEventListener('visibilitychange', onVisible);
        ctx.effect(() => () => document.removeEventListener('visibilitychange', onVisible));
        const SettingsView = createSettingsView(ctx);
        ctx.slots.inject(CONFIG_SLOT, () => ctx.slots.register({
          name: CONFIG_SLOT,
          key: BUNDLE_NAME,
          locale: NS,
        }, SettingsView));
        const UserNodeView = createUserNodeView(ctx, ctx.locale.bind(NS));
        for (const key of ['user', 'steering']) {
          ctx.slots.inject(NODE_SLOT, () => ctx.slots.register({
            name: NODE_SLOT,
            key,
            locale: 'chat',
            // Lower wins; shipped renderers use 0.
            priority: -10,
          }, UserNodeView));
        }
        // Wrap (not reimplement) the shipped reply renderer: same options, same props,
        // only the text blocks of `node` are swapped for their translations.
        const assistant = createAssistantNodeView(ctx);
        // The shipped entry owns the child slot declarations. Declaring them again makes
        // the shipped registration throw ("already declared") and blanks every reply, and
        // releasing them on unload would undeclare the shipped ones. This proxy has no own
        // keys (register/release see nothing) but answers `children[key]`, the only check
        // `renderSlot` makes, with the shipped entry's live declaration.
        const borrowedChildren = new Proxy({}, {
          get(_target, key) {
            const shipped = assistant.shippedRenderer(assistant.component);
            return shipped && shipped.children ? shipped.children[key] : undefined;
          },
        });
        ctx.slots.inject(NODE_SLOT, () => {
          return ctx.slots.register({
            name: NODE_SLOT,
            key: 'assistant-step',
            locale: 'chat',
            priority: -10,
            children: borrowedChildren,
            inject: (...args) => {
              const current = assistant.shippedRenderer(assistant.component);
              return current && typeof current.inject === 'function' ? current.inject(...args) : {};
            },
          }, assistant.component);
        });
        ctx.slots.inject(ACTION_SLOT, () => ctx.slots.register({
          name: ACTION_SLOT,
          id: 'language-bridge',
          order: 5,
          locale: NS,
        }, ReplyLanguageToggle));
        ctx.slots.inject(INPUT_SLOT, () => ctx.slots.register({
          name: INPUT_SLOT,
          id: 'language-bridge-input',
          order: 5,
          locale: NS,
        }, InputTranslationToggle));
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'language-bridge-hold',
          order: 5,
          locale: NS,
        }, HoldBanner));
      },
    };
  },
});
