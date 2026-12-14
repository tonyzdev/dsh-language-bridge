<div align="center">

<img src="icon.svg" width="88" alt="">

# dsh-language-bridge

**Attribuez une langue de travail à chaque modèle** — vous écrivez dans votre langue, le modèle répond dans sa langue de travail, et DeepSeek Flash traduit entre les deux.

<img src="https://img.shields.io/badge/DeepSeek_Harness-plugin_communautaire-4d6bfe?style=flat-square" alt="DeepSeek Harness plugin communautaire">
<img src="https://img.shields.io/badge/traduction-DeepSeek_Flash-4d6bfe?style=flat-square" alt="Traduction : DeepSeek Flash">
<img src="https://img.shields.io/badge/interface-8_langues-555?style=flat-square" alt="Interface en 8 langues">

[中文](README.md) · [English](README.en.md) · [日本語](README.ja.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md) · [Русский](README.ru.md) · [Português](README.pt.md)

[Fonctionnalités](#fonctionnalités) · [Installation](#installation) · [Paramètres](#paramètres) · [Fonctionnement](#fonctionnement) · [Détection de langue](#détection-de-langue) · [Limitations connues](#limitations-connues)

</div>

<br>

Plugin communautaire pour [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Vous écrivez dans votre langue, DeepSeek Flash traduit votre texte dans la langue de travail du modèle avant l'envoi ; la réponse du modèle est ensuite retraduite dans votre langue et affichée à sa place. Toute langue et tout modèle peuvent être configurés — par exemple : vous utilisez l'espagnol, Claude et Gemini sont réglés sur l'anglais, et un modèle chinois sur `zh-CN`.

<p align="center">
  <img src="docs/demo.gif" width="932" alt="Question posée à Claude en chinois : le modèle reçoit l'anglais et répond en anglais, l'interface affiche la traduction chinoise ; « Voir l'original » et « Voir le texte envoyé » permettent de basculer">
</p>

<p align="center"><sub>Votre langue est <code>auto</code> (elle suit l'interface en chinois) et la langue de travail de Claude est l'anglais. Une fois la réponse terminée, elle est automatiquement remplacée par sa traduction chinoise ; « Voir l'original » (查看原文) affiche la réponse anglaise du modèle, « Voir le texte envoyé » (查看发送内容) affiche le texte anglais réellement envoyé au modèle. La démonstration a été enregistrée avec l'interface en chinois.</sub></p>

## Fonctionnalités

- 🧭 **Règles modèle → langue** — liste ordonnée ; l'id du modèle est comparé à une expression régulière (insensible à la casse) et la première règle qui correspond s'applique ; les modèles sans correspondance ne sont pas modifiés.
- 🌐 **Votre langue** — n'importe quel code BCP 47 (`es`, `ja`, `zh-CN`…), ou `auto` pour suivre la langue de l'interface.
- ➡️ **Traduction des entrées** — avant l'envoi, le texte que vous écrivez est traduit dans la langue de travail. Les blocs de code, le code en ligne, les liens et les `@chemins` sont conservés tels quels.
- ⬅️ **Traduction des réponses** — à la fin de chaque tour, la réponse est remplacée par sa traduction ; « Voir l'original / Voir la traduction » bascule sur place. Le contenu de réflexion n'est pas traduit.
- 📌 **Maintien de la langue de travail** — pour les modèles pontés, une règle est ajoutée au prompt système, demandant au modèle de réfléchir et de répondre dans la langue de travail même lorsqu'il reçoit des sorties d'outils dans une autre langue.
- ⚠️ **Échecs visibles** — si la traduction échoue, le texte original est envoyé normalement, le tour n'est pas perdu, et un avertissement s'affiche sous le message.
- 🆓 **Coût nul pour une même langue** — lorsque votre langue et la langue de travail du modèle sont identiques (par exemple `en-GB` et `en`), il n'y a ni traduction, ni prompt système ajouté, ni frais.

<p align="center">
  <img src="docs/translation-failed.png" width="740" alt="En cas d'échec de la traduction, le message « ⚠ Échec de la traduction : le modèle a reçu votre texte original » s'affiche sous le message">
  <br>
  <sub>En cas d'échec de la traduction, le texte original est envoyé normalement et un avertissement s'affiche sous le message.</sub>
</p>

## Installation

**Prérequis :** DeepSeek Harness (testé avec les versions 0.2.1-rc.5 et 0.3.0-rc.1 sous Linux), configuré avec une clé API DeepSeek ou connecté à un compte DeepSeek ; c'est DeepSeek Flash qui assure la traduction.

**Le plus rapide :** collez ceci dans n’importe quelle conversation DSH et laissez l’agent l’installer :

```text
Install the DeepSeek Harness plugin https://github.com/tonyzdev/dsh-language-bridge into my current profile. If you have the plugin_manager tool, call install_bundle to install and enable it. Otherwise read the profile name ($DSH_PROFILE in bash, $env:DSH_PROFILE in PowerShell) and run `dsh plugin --profile <profile> add github:tonyzdev/dsh-language-bridge`, using the bundled CLI next to app.asar (runtime/cli/bin/dsh, or dsh.cmd on Windows) when the profile is desktop; ask for sandbox approval if needed. Do not edit profile files by hand.
```

Sur la page « Plugins » du Harness, cliquez sur **Add plugin** et saisissez l'adresse ci-dessous. Une fois l'installation terminée, cliquez sur **Enable now**. Si les boutons du plugin n'apparaissent pas, rechargez la page ou redémarrez DeepSeek Harness.

```
https://github.com/tonyzdev/dsh-language-bridge
```

<details>
<summary><b>Installation ou désinstallation en ligne de commande</b></summary>

<br>

Quittez d'abord complètement DeepSeek Harness, puis exécutez (le chemin de `dsh` indiqué est celui de macOS) :

```sh
DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
"$DSH" plugin --profile desktop add github:tonyzdev/dsh-language-bridge
```

Pour modifier le code, clonez le dépôt et installez-le sous forme de lien ; vos modifications s'appliquent alors directement à cette copie :

```sh
git clone https://github.com/tonyzdev/dsh-language-bridge ~/.dsh/local-plugins/dsh-language-bridge
"$DSH" plugin --profile desktop add link:$HOME/.dsh/local-plugins/dsh-language-bridge
```

Pour le retirer, désinstallez-le depuis la page « Plugins », ou quittez le Harness et exécutez :

```sh
"$DSH" plugin --profile desktop remove dsh-language-bridge
```

</details>

## Paramètres

Ouvrez « Plugins → Language Bridge » ; une fois enregistrés, les paramètres prennent effet dès l'étape suivante, sans redémarrage.

<p align="center">
  <img src="docs/settings.gif" width="833" alt="Ajout de la règle qwen → zh-CN : une expression régulière invalide est signalée immédiatement, le test d'un id de modèle indique quelle règle correspond, les modifications prennent effet après enregistrement">
</p>

| Champ | Description |
| --- | --- |
| **Your language** | Avec `auto`, le navigateur transmet la langue de l'interface au Host, qui l'enregistre ; la langue d'interface `zh` est traitée comme `zh-CN`. |
| **Model rules** | Les règles peuvent être ajoutées, supprimées et déplacées vers le haut ou le bas. Les expressions régulières et les codes de langue sont validés en temps réel dans le formulaire ; l'enregistrement est impossible tant qu'il reste une erreur. |
| **Test a model id** | Saisissez un id de modèle pour voir quelle règle correspond et si une traduction est nécessaire. |

**Règles par défaut**

| Regex de l'id du modèle | Langue de travail |
| --- | :---: |
| `claude` | `en` |
| `gemini` | `en` |
| `(^\|[^a-z0-9])(chat)?gpt($\|[^a-z])` | `en` |

La règle GPT comporte des délimiteurs : elle correspond à `gpt-5`, `openai/gpt-4o`, `chatgpt-4o` et `gpt-oss`, sans capturer par erreur des id comme `egpt-1` ou `mygpt`.

> [!TIP]
> Les paramètres sont stockés dans `$DSH_HOME/storages/language-bridge.json` (`DSH_HOME` vaut `~/.dsh` par défaut) et ont priorité sur `cordis.patch.yml`. Vous pouvez aussi définir des valeurs initiales dans `cordis.patch.yml` avec `rules` et `userLanguage`, et ajuster le comportement avec `provider` (`auto` / `deepseek-official` / `deepseek-account`), `translateInput` et `translateOutput`.

## Fonctionnement

```mermaid
flowchart LR
    A([Votre saisie]) -- Détection de langue --> B[DeepSeek Flash<br/>Traduction]
    B --> C[["Modèle<br/>langue de travail + règle du prompt système"]]
    C -- Détection de langue --> D[DeepSeek Flash<br/>Traduction]
    D --> E([Réponse affichée])
    classDef tr fill:#4d6bfe,stroke:#4d6bfe,color:#fff
    classDef model fill:#1f2335,stroke:#4d6bfe,color:#fff
    class B,D tr
    class C model
```

<p align="center"><sub>Lorsque la détection de langue conclut que le texte est déjà dans la langue cible, la traduction est ignorée et le texte est envoyé ou affiché directement.</sub></p>

| Fichier | Emplacement | Rôle |
| --- | :---: | --- |
| `index.js` | Host | `agent/pre-step` traduit les entrées ; section du prompt système ; endpoints `/api/language-bridge/*` (traduction des réponses, lecture et écriture des paramètres, remontée de la langue de l'interface ; réservés au propriétaire, « owner ») |
| `rules.js` | Partagé | Correspondance des règles, validation des codes de langue, fusion des paramètres, texte du prompt système (fonctions pures) |
| `detect.js` | Partagé | Détermine si un texte doit encore être traduit (fonction pure) |
| `protect.js` | Partagé | Protège le code et les liens par des espaces réservés, traduit par morceaux |
| `client.js` | Navigateur | Remplacement et bascule des réponses sur place, « Voir le texte envoyé / Voir l'original » et avertissement d'échec sur les messages utilisateur, page des paramètres |
| `cordis.patch.yml` | Patch | Insère la ligne du service translator et celle de ce plugin |

<details>
<summary><b>Détails d'implémentation</b></summary>

<br>

- La traduction passe par `@deepseek-ai/dsh-experimental-translator`, fourni avec dsh, en privilégiant `deepseek-official` (clé API) puis `deepseek-account`. Les résultats payés sont stockés dans la session ; rouvrir la session n'entraîne pas de nouveaux frais.
- Le texte original est stocké dans le champ `source.languageBridge` du message ; le modèle ne le voit pas, il sert uniquement à l'affichage dans l'interface.
- Seuls les messages que vous écrivez sont traduits ; le contexte injecté par le système et les messages des sous-agents ne le sont pas.
- Si le modèle de traduction perd les espaces réservés, seul le texte situé entre eux est traduit, afin de garantir qu'aucun code ni lien ne soit perdu.
- La page des paramètres utilise l'emplacement `plugins.bundle.config` de la page de détail du plugin, et non le formulaire de configuration intégré au Harness : ce dernier nécessite `schemastery`, un paquet que les plugins locaux installés via `link:` ne parviennent pas à résoudre.

</details>

## Détection de langue

`needsTranslation(text, { target, source })` détermine si un texte doit encore être traduit vers `target`, en examinant successivement :

1. **Suppression du contenu non textuel** — les fragments protégés ainsi que les mots ressemblant à du code (`parseConfig`, `foo_bar`, `src/app.ts`, `v2`, `--flag`, abréviations). S'il ne reste aucune lettre, pas de traduction.
2. **Comparaison des écritures** — l'écriture utilisée par la langue cible est déduite avec `Intl.Locale`, sans table de langues. Si une autre écriture non latine occupe une part suffisante du texte, on traduit. Lorsque la cible n'utilise pas l'écriture latine, les lettres latines doivent représenter plus de 60 % du texte pour être considérées comme une langue étrangère, car les termes anglais sont fréquents dans les textes en chinois, japonais, coréen ou russe.
3. **Comparaison des mots-outils** — les langues partageant la même écriture (comme l'espagnol et l'anglais) sont distinguées grâce aux tables intégrées de mots-outils pour 17 langues. Si une autre langue domine nettement, on traduit ; si la langue cible domine nettement, on ne traduit pas.
4. **Toujours indécis** — on ne renonce à traduire que si votre langue et la cible utilisent des écritures différentes (un utilisateur japonais qui saisit `run tests`) ; dans tous les autres cas, on traduit.

> [!IMPORTANT]
> Le compromis retenu est de **préférer traduire trop plutôt que pas assez**. Une traduction superflue ne coûte qu'une petite requête DeepSeek Flash, et lorsque la traduction est identique à l'original, le texte n'est pas remplacé et le bouton de bascule n'est pas affiché ; une traduction manquée, en revanche, signifie que le modèle reçoit un texte dans la mauvaise langue sans que personne ne s'en aperçoive.

Le prix à payer :

- un utilisateur hispanophone qui saisit une phrase courte sans mots-outils, comme `run tests`, déclenche un appel supplémentaire ;
- pour les paires de langues de même écriture sans table de mots-outils (par exemple un utilisateur indonésien avec un modèle en swahili), chaque segment déclenche un appel ;
- lorsqu'un texte ne contient que des caractères han, il est impossible de distinguer le chinois du japonais, ni le chinois simplifié du traditionnel ; le texte est alors considéré comme à traduire.

## Migration depuis claude-zh-bridge

Ce plugin remplace `claude-zh-bridge`, son prédécesseur limité au chinois. Si vous n'avez jamais utilisé l'ancien plugin, vous pouvez passer cette section.

> [!WARNING]
> N'activez pas les deux plugins en même temps, sinon le texte serait traduit deux fois. Désinstallez d'abord l'ancien plugin depuis la page « Plugins », ou en ligne de commande :
>
> ```sh
> DSH="/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh"
> "$DSH" plugin --profile desktop remove @local/claude-zh-bridge
> ```

Les anciennes sessions ne sont pas affectées : le texte original que l'ancien plugin stockait dans `source.claudeZhBridge` s'affiche toujours. La clé du cache de traduction comprend le fragment de texte, la langue et la route ; ce plugin conserve les mêmes espaces réservés et le même découpage en morceaux (garantis par des tests unitaires), de sorte que, lorsque votre langue est résolue en `zh-CN`, les traductions déjà payées dans les anciennes sessions sont réutilisées directement.

## Développement

```sh
node --test test/*.test.js
```

Les tests couvrent l'ordre et la correspondance des règles, la détection de langue (latin ↔ latin, CJK/cyrillique/arabe/devanagari dans les deux sens, texte mêlé d'identifiants), les fragments protégés, le repli en cas de perte des espaces réservés, ainsi que la lecture de l'ancien champ et l'affichage de l'avertissement d'échec.

> [!NOTE]
> Après modification de `index.js` ou de `cordis.patch.yml`, redémarrez DeepSeek Harness ; si l'interface ne change pas après modification de `client.js`, réinstallez le plugin et rechargez la page.

## Limitations connues

> [!CAUTION]
> **La règle du prompt système augmente la probabilité, mais ne contraint pas le modèle.** Des cas de non-respect ont été observés lors des tests : quand la traduction a échoué et que Claude a reçu directement du japonais, il a répondu en japonais ; quand la règle a été ajoutée en cours de session, Gemini Flash Lite, dont l'historique était déjà en espagnol, a continué à répondre en espagnol. Une réponse déjà dans votre langue n'est pas retraduite.

- Le contenu de réflexion visible dépend de la route du modèle et peut n'être qu'un résumé ; s'il n'est pas visible, il est impossible de vérifier dans quelle langue le modèle réfléchit.
- Seuls les blocs de code, le code en ligne, les liens et les `@chemins` sont protégés. Les commandes et citations sans accents graves sont également traduites, par exemple les chaînes dans `printf "..."`. Placez entre accents graves tout contenu qui ne doit pas être traduit. Un passage en chinois inséré dans une phrase en anglais sera lui aussi traduit.
- Le journal de session et l'entrée du modèle contiennent la traduction (le plugin ne peut réécrire le message qu'avant son enregistrement) ; le texte original ne sert qu'à l'affichage dans l'interface.
- La réponse n'est remplacée par sa traduction qu'à la fin du tour ; pendant la génération, c'est le texte original du modèle qui s'affiche.
- Avec `auto`, tant que le navigateur n'a pas transmis la langue de l'interface, il est impossible de savoir si les langues sont identiques ; pendant ce temps, seule la détection de langue est utilisée.
- Chaque segment de texte non mis en cache correspond à une requête DeepSeek Flash payante.
- Les textes des boutons et des avertissements sont disponibles en huit langues : chinois, anglais, japonais, espagnol, français, allemand, russe et portugais ; la page des paramètres n'existe qu'en chinois et en anglais, les autres langues affichent l'anglais.
- Lorsqu'il est activé en même temps que le bundle officiel « 推理翻译 » (traduction du raisonnement), chacun des deux monte sa propre instance du service translator, ce qui peut provoquer des conflits.
- Le plugin prend en charge le rendu des messages utilisateur ; une mise à niveau du Harness modifiant la structure du Chat peut nécessiter des ajustements.
