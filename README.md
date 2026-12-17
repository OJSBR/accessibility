# Accessibility Block (Zoom & Contrast) — OJS plugin

[![OJS](https://img.shields.io/badge/OJS-3.3%20%7C%203.4%20%7C%203.5-brightgreen)](https://pkp.sfu.ca/ojs/)
[![Version](https://img.shields.io/badge/version-4.0.0.2-blue)](version.xml)
[![License](https://img.shields.io/badge/license-GPL--3.0-lightgrey)](LICENSE)

**⬇️ Install package:** [OJS 3.5](https://github.com/OJSBR/accessibility/releases/download/5.0.0.2/accessibility-5.0.0.2.tar.gz) · [OJS 3.4](https://github.com/OJSBR/accessibility/releases/download/4.0.0.2/accessibility-4.0.0.2.tar.gz) · [OJS 3.3](https://github.com/OJSBR/accessibility/releases/download/3.0.0.2/accessibility-3.0.0.2.tar.gz) — or browse all [Releases](../../releases).

> **This is the `stable-3_4_0` branch (OJS 3.4).** For OJS 3.5 use the
> [`stable-3_5_0`](../../tree/stable-3_5_0) branch.

A **block plugin** for **Open Journal Systems (OJS)** that adds a sidebar widget with
**reader accessibility controls**: **zoom in (A+)**, **zoom out (A−)**, a **high-contrast**
toggle and a **reset** button — no core patching, no external dependencies, and preferences
that **persist across pages**.

> **Developed and maintained by [OJSBR](https://ojsbr.com).** See the
> [Credits & authorship](#credits--authorship) section below.

## Compatibility & branches

| OJS version | Branch | Plugin release |
|-------------|--------|----------------|
| OJS 3.5.x   | [`stable-3_5_0`](../../tree/stable-3_5_0) *(default)* | 5.0.0.2 |
| OJS 3.4.x   | [`stable-3_4_0`](../../tree/stable-3_4_0) | 4.0.0.2 |
| OJS 3.3.x   | [`stable-3_3_0`](../../tree/stable-3_3_0) | 3.0.0.2 |

The three branches behave the same. The locale folders follow each OJS line: OJS 3.5 uses the
short codes (`fr`, `pt`, `nb_NO`, `sr_Latn`, `zh_Hans`), OJS 3.4 the codes `fr_FR`, `pt_PT`, `nb`,
`sr@latin`, `zh_CN`, and OJS 3.3 the five-letter codes of its registry (38 languages on 3.4 and
3.5; the 33 of them that OJS 3.3 knows on 3.3).

## The problem

Readers with low vision need larger text and stronger contrast, and many of them do not know
the browser's zoom shortcut or use a device where it breaks the layout. Journal themes rarely
offer either, and an accessibility statement that points to browser settings leaves the
reader on their own.

## What it does

- **Zoom in / out** — enlarges text and spacing in 10% steps (100%–200%) by scaling the root
  font size, so the page reflows inside the window, with no sideways scrolling, and the theme's
  small-screen layout keeps working. Text that a theme fixes in px (headings, buttons, menus) is
  enlarged by the same factor; long links and button labels wrap instead of widening the page.
- **High contrast** — toggles a high-contrast theme (black background, white text, yellow
  links) over the entire site for low-vision readers. Backgrounds are solid black, so dropdown
  menus and sticky headers keep covering the content below them; mobile menu buttons, dropdown
  carets and the ROR logo stay visible.
- **Reset** — returns zoom and contrast to their defaults in one click.
- **Persistent** — the reader's choices are stored in `localStorage` and re-applied on every
  page that shows the block, until reset. Pages without the block are left alone, so a reader
  can always reach the reset button of whatever mode is on.
- **Accessible by design** — real `<button>` elements with `aria-label`, `aria-pressed`,
  a visually-hidden `aria-live` region announcing the zoom level, and 40&nbsp;px minimum
  touch targets.
- **On-theme** — the buttons reuse the active theme's own button style (the same dynamic
  colour as the journal galley buttons), with a safe fallback on themes that don't define it.
- **Multilingual** — ships in 38 languages (33 on OJS 3.3).

## Installation

1. Download the release for your OJS version (or clone the matching branch).
2. Install via **Settings → Website → Plugins → Upload A New Plugin**, or extract the folder
   into `plugins/blocks/` so you get `plugins/blocks/accessibility/`. Do not rename the folder:
   OJS derives the plugin from the directory name.
3. Enable **Accessibility Block (Zoom & Contrast)** under the *Block* plugins list.
4. Place the block in your sidebar under **Settings → Website → Appearance → Sidebar**
   (drag it into the sidebar column; the top is a good spot for accessibility controls).

## How it works (technical)

- A `BlockPlugin` renders `templates/block.tpl` into the sidebar. The styles and the script
  are files (`css/accessibility.css`, `js/accessibility.js`), cached by the browser like any
  other asset. Blocks are loaded while the sidebar is rendered, after the page head, so the
  script is queued with `addJavaScript` (printed at the end of the page) and the stylesheet is
  linked from the block itself.
- **Zoom** scales the root font size (and the body's, in proportion), so text and spacing sized
  in rem or em grow and reflow. Text that keeps its size (fixed in px by the theme) gets an inline
  size scaled by the same factor, and its own inline size back on reset; when most of the sampled
  page text does not grow it falls back to `document.documentElement.style.zoom`. **Contrast** toggles a
  `html.ojsbr-a11y-contrast` class carrying the high-contrast rules. Both preferences are
  persisted in `localStorage`; storage blocked by the browser does not break the page.
- The control buttons carry the active theme's button class, so they inherit the journal's
  dynamic colour. A **zero-specificity `:where()` fallback** provides a sensible colour on
  themes that don't define that class, keeping the plugin portable.
- The class is `AccessibilityBlockPlugin`, loaded through `index.php` like PKP's own `browse` block; the
  name is kept because renaming it would reset the plugin's settings and its place in the sidebar.
- No core files are touched and no database schema is added, so it is fully
  upgrade-compatible; disabling the plugin removes the block entirely.

## Tests

- **PHPUnit** (`tests/*Test.php`, on PKP's `PKPTestCase`): the plugin class against the installed
  PKP, the script queued for reader pages only, a template without inline scripts or styles, the
  zoom level announced in the page language, escaped attributes, and the translations. From the
  OJS root:

  ```bash
  lib/pkp/lib/vendor/bin/phpunit --configuration lib/pkp/tests/phpunit.xml --no-coverage "$PWD/plugins/blocks/accessibility/tests"
  ```

  (On OJS 3.3 the PHPUnit configuration is `lib/pkp/tests/phpunit-env1.xml`.)

- **Cypress** (`cypress/tests/functional/AccessibilityBlock.cy.js`, run by
  [pkp-github-actions](https://github.com/pkp/pkp-github-actions) on every push to the OJS 3.4 and
  3.5 branches; PKP's CI no longer starts OJS 3.3 on current runners, so on 3.3 it is run on an
  installation): enables the
  plugin and places the block in the sidebar when needed (restoring the sidebar afterwards), then
  checks what a reader gets — four labelled controls, the assets loaded once, zoom within its
  limits, text fixed in px enlarged and given back, high contrast and zoom kept on the next page,
  and reset.
- Verified on OJS 3.5.0.3, 3.4.0.10 and 3.3.0.22.

## Tested themes

Checked by eye and with automated page checks on OJS 3.4.0.13 with the PKP themes below, at
1366&times;900 and 375&times;812, on the home page, an article and the archive: zoom at 150% and 200%
(all text grows, no sideways scrolling), high contrast, and high contrast with the menu open.

| Theme | Version |
|---|---|
| Default | OJS 3.4.0.13 |
| Default Manuscript | 1.0.4.1 |
| Bootstrap 3 | 3.4.0.4 |
| Classic | 1.1.2.3 |
| Health Sciences | 1.1.2.4 |
| Immersion | 1.1.2.6 |
| Pragma | 1.1.2.3 |

On narrow columns at 200% a long word can break across lines (e.g. a sidebar title in
Bootstrap 3), which is how the page avoids sideways scrolling.

Tests are kept in the repository and are not part of the release package.

## Credits & authorship

- **Developed and maintained by** [OJSBR](https://ojsbr.com) — original plugin.
- Distributed under the **GNU GPL v3**.

## AI use

Generative AI (Claude, by Anthropic) was used to write and run tests, improve the code and bring
it in line with PKP standards. Every change is reviewed and tested by OJSBR, which is responsible
for the published releases.

## Contributing

Issues and pull requests are welcome. Please target the branch matching the OJS version you
are working against. See [`CONTRIBUTING.md`](CONTRIBUTING.md).

## License

Distributed under the **GNU GPL v3**. See [`LICENSE`](LICENSE) and `docs/COPYING`.

---

## 🇧🇷 Português

Um **plugin de bloco** para o **Open Journal Systems (OJS)** que adiciona, na barra lateral,
**controles de acessibilidade para o leitor**: **aumentar zoom (A+)**, **diminuir zoom (A−)**,
alternar **alto contraste** e um botão de **redefinir** — sem alterar o núcleo, sem
dependências externas, e com as preferências **persistindo entre as páginas**.

> **Desenvolvido e mantido pela [OJSBR](https://ojsbr.com).** Veja a seção
> [Créditos e autoria](#créditos-e-autoria) abaixo.

> **Esta é a branch `stable-3_4_0` (OJS 3.4).** Para o OJS 3.5 use a branch
> [`stable-3_5_0`](../../tree/stable-3_5_0).

### Compatibilidade e branches

| Versão do OJS | Branch | Release do plugin |
|---------------|--------|-------------------|
| OJS 3.5.x     | [`stable-3_5_0`](../../tree/stable-3_5_0) *(padrão)* | 5.0.0.2 |
| OJS 3.4.x     | [`stable-3_4_0`](../../tree/stable-3_4_0) | 4.0.0.2 |
| OJS 3.3.x     | [`stable-3_3_0`](../../tree/stable-3_3_0) | 3.0.0.2 |

As três branches se comportam igual. As pastas de idioma seguem cada linha do OJS: o 3.5 usa os
códigos curtos (`fr`, `pt`, `nb_NO`, `sr_Latn`, `zh_Hans`), o 3.4 os códigos `fr_FR`, `pt_PT`,
`nb`, `sr@latin`, `zh_CN`, e o 3.3 os códigos de cinco letras do seu registro (38 idiomas no 3.4
e no 3.5; os 33 que o OJS 3.3 conhece no 3.3).

### O problema

Leitores com baixa visão precisam de texto maior e contraste mais forte, e muitos não conhecem o
atalho de zoom do navegador ou usam um aparelho em que ele quebra o layout. Os temas das revistas
raramente oferecem uma coisa ou outra.

### O que faz

- **Aumentar / diminuir zoom** — aumenta texto e espaçamentos em passos de 10% (100%–200%)
  escalando a fonte raiz, então a página se reorganiza dentro da janela, sem rolagem lateral, e o
  layout do tema para telas pequenas continua funcionando. O texto que o tema fixa em px
  (títulos, botões, menus) cresce na mesma proporção; links longos e rótulos de botão quebram a
  linha em vez de alargar a página.
- **Alto contraste** — ativa um tema de alto contraste (fundo preto, texto branco, links
  amarelos) sobre todo o site, para leitores com baixa visão. Os fundos são pretos sólidos, então
  menus suspensos e cabeçalhos fixos continuam cobrindo o conteúdo de baixo; o botão do menu no
  celular, as setas dos menus e o logo do ROR continuam visíveis.
- **Redefinir** — volta zoom e contraste ao padrão num clique.
- **Persistente** — as escolhas do leitor ficam salvas em `localStorage` e são reaplicadas em
  cada página que mostra o bloco, até que ele redefina. Páginas sem o bloco ficam intactas, para
  o leitor sempre alcançar o botão de redefinir.
- **Acessível por padrão** — botões `<button>` reais com `aria-label`, `aria-pressed`, uma
  região `aria-live` invisível que anuncia o nível de zoom e alvos de toque de no mínimo
  40&nbsp;px.
- **No tema** — os botões reutilizam o estilo de botão do tema ativo (a mesma cor dinâmica dos
  botões de galley da revista), com um fallback seguro em temas que não o definam.
- **Multilíngue** — vem em 38 idiomas (33 no OJS 3.3).

### Instalação

Instale em **Configurações → Website → Plugins → Enviar um novo plugin**, ou extraia a pasta
em `plugins/blocks/` (ficando `plugins/blocks/accessibility/`); não renomeie a pasta. Ative o **Accessibility Block
(Zoom & Contrast)** na lista de plugins de *Bloco* e posicione o bloco em **Configurações →
Website → Aparência → Barra lateral** (arraste para a coluna da barra lateral — o topo é um
bom lugar para os controles de acessibilidade).

### Como funciona (técnico)

- Um `BlockPlugin` renderiza `templates/block.tpl` na barra lateral. Estilos e script são
  arquivos (`css/accessibility.css`, `js/accessibility.js`), guardados em cache pelo navegador.
  Os blocos são carregados durante a renderização da barra lateral, depois do cabeçalho da
  página: o script entra pelo `addJavaScript` (impresso no fim da página) e a folha de estilos é
  ligada pelo próprio bloco.
- O **zoom** escala a fonte raiz (e a do body, na mesma proporção), então texto e espaçamentos
  em rem ou em crescem e se reorganizam. O texto que não cresce (fixo em px pelo tema) recebe um
  tamanho próprio na mesma proporção, e volta ao tamanho dele ao redefinir; quando a maior parte
  do texto da página não cresce, usa `document.documentElement.style.zoom`. O **contraste** alterna a classe
  `html.ojsbr-a11y-contrast` com as regras de alto contraste. As duas preferências são salvas
  em `localStorage`; armazenamento bloqueado pelo navegador não quebra a página.
- Os botões recebem a classe de botão do tema ativo, herdando a cor dinâmica da revista. Um
  **fallback de especificidade zero (`:where()`)** garante uma cor sensata em temas que não
  definam essa classe, mantendo o plugin portável.
- A classe é `AccessibilityBlockPlugin`, carregada pelo `index.php` como o bloco `browse` da própria PKP;
  o nome fica porque renomear apagaria a configuração do plugin e a posição dele na barra lateral.
- Nenhum arquivo do núcleo é alterado e nenhum schema de banco é adicionado — é totalmente
  compatível com upgrades; desativar o plugin remove o bloco por completo.

### Testes

PHPUnit em `tests/*Test.php`, sobre o `PKPTestCase` do PKP (no OJS 3.3 com
`lib/pkp/tests/phpunit-env1.xml`), e Cypress em `cypress/tests/functional/`, rodado pelo
[pkp-github-actions](https://github.com/pkp/pkp-github-actions) a cada push nas branches do OJS 3.4 e
3.5 (o CI da PKP não sobe mais o OJS 3.3 nos runners atuais; no 3.3 ele roda numa instalação): liga o
plugin e põe o
bloco na barra lateral quando preciso (devolvendo a barra lateral como estava) e confere o que o
leitor recebe — quatro controles com nome acessível, arquivos carregados uma vez, zoom dentro dos
limites, texto fixo em px aumentado e devolvido, contraste e zoom mantidos na página seguinte e
redefinir. Verificado no OJS 3.5.0.3, 3.4.0.10 e 3.3.0.22. Os testes ficam no repositório e não vão
no pacote de release.

### Temas testados

Conferido na tela e com verificações automáticas no OJS 3.4.0.13 com os temas da PKP abaixo, em
1366&times;900 e 375&times;812, na página inicial, num artigo e no arquivo: zoom de 150% e 200% (todo o
texto cresce, sem rolagem lateral), alto contraste e alto contraste com o menu aberto.

| Tema | Versão |
|---|---|
| Default | OJS 3.4.0.13 |
| Default Manuscript | 1.0.4.1 |
| Bootstrap 3 | 3.4.0.4 |
| Classic | 1.1.2.3 |
| Health Sciences | 1.1.2.4 |
| Immersion | 1.1.2.6 |
| Pragma | 1.1.2.3 |

Em colunas estreitas, a 200% uma palavra longa pode quebrar entre linhas (por exemplo um título
da barra lateral no Bootstrap 3): é assim que a página evita a rolagem lateral.

### Créditos e autoria

- **Desenvolvido e mantido pela** [OJSBR](https://ojsbr.com) — plugin autoral.
- Distribuído sob a **GNU GPL v3**.

### Uso de IA

Foi usada IA generativa (Claude, da Anthropic) para escrever e rodar testes, melhorar o código e
alinhá-lo aos padrões da PKP. Toda mudança é revisada e testada pela OJSBR, que responde pelas
releases publicadas.

### Licença

Distribuído sob a **GNU GPL v3**. Veja [`LICENSE`](LICENSE) e `docs/COPYING`.
