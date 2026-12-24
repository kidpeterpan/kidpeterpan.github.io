# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Hugo static site at kidpeterpan.github.io: a portfolio of the owner's free, open source apps, in English with Thai, Simplified Chinese, Japanese and Korean translations (see **Languages**). It has:
- product pages for **open-mtp-client** (a Mac app for Android file transfer) and **Inkbound** (an Obsidian plugin that exports notes to EPUB for e-readers)
- two browser **mini apps** under `/apps/`: a Thai mortgage calculator and an OpenCode Go model comparison

The old Thai blog (articles, Go and Git courses, book notes) was removed in `specs/006-portfolio-redesign`. Its URLs now 404 on purpose.

**Look**: a retro CDE/Motif desktop (the 1990s Solaris/HP-UX look) with modern usability. Pages are stacked windows on a stippled desktop.
- Palettes: "Default" (light, cool slate) and "Midnight" (dark), named after CDE palettes. Every color is a token on `:root` / `html[data-theme="dark"]`: `--desk-a`/`--desk-b` (stipple), `--face`, `--hi`, `--sh`, `--edge` (bevels), `--paper` (reading surface), `--title`, `--accent`, `--term-*` (xterm). Midnight's `--edge` is light on purpose: a dark edge on a dark face cannot reach 3:1.
- Structure: a window is `.win.out` > `.win-bar` + `.win-body` > `.well.in`. `layouts/partials/window-bar.html` renders the title bar (`tag` is `h2` or `p`; the min/max/menu buttons are decorative and `aria-hidden`). Bevels are `.out` (raised) and `.in` (sunken), each with a 1px `--edge` outline. The homepage hero is an `xterm` window and the header is the front panel. Do not style a bare `p` or `h2` inside a window by tag: it will hit the title bar (this happened once on `.not-found`).
- Fonts: the system UI font for body, IBM Plex Mono for window chrome, buttons and the terminal, IBM Plex Sans Thai for Thai (`lang` `th` or `th-TH`). Chinese, Japanese and Korean use system fonts only (see **Languages**).
- The signature element is still the "route" cable (`route_from` → `route_to`): a dashed cable between two bevel nodes, on product pages and homepage rows.
- Light and dark mode use a `data-theme` attribute, toggled by `static/js/theme.js` and saved in `localStorage` under `mha-theme`. The key name is kept from the old theme so returning visitors keep their choice. The toggle button shows the palette name and sets `aria-pressed`.
- Accessibility rules the CSS keeps: 44px controls, a 3px `--accent` focus ring, a `forced-colors` block and a `prefers-contrast: more` block near the end of `main.css`, and the cursor blink only under `prefers-reduced-motion: no-preference`.

## Commands

- `make start`: run the Hugo dev server in the background on port 1313. It uses `nohup`, tracks its PID in `.hugo-server.pid`, and logs to `hugo-server.log`. **It also renders into `public/`**, so while it runs, inspect production output with `hugo --minify -d <other dir>` instead of reading `public/`.
- `make stop`: kill the backgrounded dev server.
- `make restart`: stop, then start.
- `hugo server`: run the dev server in the foreground.
- `hugo --minify`: the production build (what CI runs). It writes to `public/` and must finish with zero warnings.
- `npm test`: Node's test runner over `tests/*.test.mjs`. `i18n.test.mjs`, `i18n-switcher.test.mjs` and `i18n-typography.test.mjs` read the language list from `hugo.toml`, so a new language is tested as soon as it is configured. It covers the mini apps' core logic (`assets/js/apps/*-core.js`) and the skin: palette contrast and accessibility rules in the CSS (`skin-tokens`), page structure (`skin-markup`), and that every page keeps its h1 and its links (`skin-parity`, compared with `tests/fixtures/parity-baseline.json`; regenerate that file only when you change a heading or link on purpose). The skin tests build the site, so `hugo` must be on `PATH` (or set `HUGO=/path/to/hugo`); Hugo 0.170 also needs Node ≥22.
- `npm ci`: install the Tailwind dependencies.

There is no linter. `.github/workflows/deploy.yml` builds with Hugo and deploys `public/` to GitHub Pages on every push to `main`, so a push to `main` is a live deploy.

## Architecture

**Content vs. presentation split**: `content/` holds only Markdown and TOML front matter, with no HTML. `layouts/` holds the Go templates.

`assets/css/main.css` is the single stylesheet. It is plain CSS compiled through Hugo Pipes (`css.TailwindCSS`) in `layouts/partials/css.html`: fingerprinted and minified in production, linked plainly in development. All colors and fonts are tokens on `:root` / `html[data-theme="dark"]`.

The mini-app rules at the end of the file still read the old token names (`--green`, `--red`, `--shadow-pop`, `--line-strong`, …). Those names are kept as aliases of the new tokens on purpose. Don't delete them.

**Product pages** are leaf bundles at the content root (`content/open-mtp-client/index.md`, `content/inkbound/index.md`) with `layout = 'project'`, rendered by `layouts/_default/project.html`.
- Structured facts live in front matter: `version`, `cta`, `cta_kind`, `repo_url`, `requirements`, `steps`, `notice`, `faq`, `route_from`/`route_to`, `hero_image`, `seo_title`, and so on. See `specs/006-portfolio-redesign/data-model.md`.
- Prose sections (`## The problem`, `## How it works`, …) live in the body.
- A release is a one-line edit to `version`. The buttons point at "latest" pages, never at version-named files.
- The homepage lists every `project` page by `params.order`. Leaf bundles are not sections, so the nav is written by hand in `layouts/partials/nav-links.html`. The header has one link per kind (Apps goes to `#apps` on the homepage, Mini apps, Games); the footer also names the products and GitHub.

**Games** are leaf bundles in `content/games/<slug>/`, rendered by `layouts/games/{list,single}.html`; `partials/game-list.html` draws the rows on `/games/` and on the homepage.
- The game itself is a finished build in `static/games/<slug>/play/`, copied in from its own project. Never edit it here. It must use relative paths (`vite build --base ./`), and an update replaces the whole folder.
- Each build has its own `index.html`, so it counts as a page in `skin-parity`. `tests/games.test.mjs` checks that every game is listed and that its build is complete.

**Screenshots**: every image goes through `layouts/partials/shot.html` (via `shot-pictures.html` and `shot-picture.html`). These output `<picture>` with WebP plus a fallback, intrinsic `width`/`height`, and `loading="lazy"` (`fetchpriority="high"` for the hero).
- A sibling `<name>-dark.<ext>` is a dark-mode twin that CSS swaps in by `data-theme`.
- Body images are plain Markdown. `layouts/_default/_markup/render-image.html` routes them through `shot.html`.
- A standalone image becomes a `<figure>` (`wrapStandAloneImageWithinParagraph = false`). Images that share a paragraph become inline `<span class="shot">`, and `.prose p:has(> .shot + .shot)` lays them side by side.
- Never hotlink images. Copy them into the bundle.

**Languages**: English at the root (`/`), then `/th/`, `/zh-cn/`, `/ja/`, `/ko/`. Hugo's own multilingual mode, translation by file name (`index.th.md` beside `index.md`; `_index.th.md` for the home page).
- Translated: the home page and the three product pages. **Not translated**: `/apps/`, the mini apps, `/games/` and the games (English only; the switcher sends their visitors to that language's home page, and the home pages of every language list the English mini apps and games under `lang="en-US"`).
- `[languages.<key>]` in `hugo.toml` carries `locale` (also the `<html lang>` and `hreflang` value), `label` (the native name shown in the switcher), `weight`, and its own `params.siteTitleFull` and `params.description`. `hugo.Sites.Default` is the English site (`site.Sites` is deprecated).
- **A translated file carries only translatable fields** (see `tests/i18n.test.mjs`: `NEUTRAL` and `TRANSLATABLE`). `version`, `repo_url`, `license`, `os`, `order`, `images`, `hero_image`, `icon`, URLs and `cta_kind` live only in the English file; `partials/product-params.html` merges them in. Templates read product fields through it, never `.Params` directly, so a release is still a one-line edit of `version`. A translated file also needs `layout = 'project'` and `date`.
- UI strings are in `i18n/<key>.toml`, flat `key = "value"` lines (the tests parse them with one regex). Every language file has exactly the keys of `en.toml`. Values that contain HTML go through `safeHTML` in the template.
- Internal links use `relLangURL` so they stay in the language; the Mini apps and Games links use `relURL` and carry `lang`. The switcher is `partials/lang-switch.html`; a 404 page never counts as a translation and carries no `hreflang`. JSON-LD `@id`s always name the default-language home (one Person, one WebSite).
- Fonts: CJK pages redefine `--font-body`, `--font-mono` and `--font-chrome` on `html[lang|="zh"|"ja"|"ko"]` (no webfont), with line-height 1.7 (Korean also `word-break: keep-all`). Use `[lang|="th"]`-style selectors: `:lang(th)` matches every descendant and would override the monospace chrome, and an exact `[lang="th"]` misses `th-TH`. The palette names come from i18n through `data-pal-light`/`data-pal-dark` on the toggle; `theme.js` holds no words.
- Hugo writes `/en/index.html` as a redirect to `/`, and `/sitemap.xml` is a sitemap index (`/en/sitemap.xml`, `/th/sitemap.xml`, ...). `tests/helpers/build.mjs` skips the redirect stub.
- **To add a language**: a `[languages.<key>]` block (with `hasCJKLanguage = true` for CJK), `i18n/<key>.toml`, `content/_index.<key>.md` and `content/<product>/index.<key>.md` for the three products, a font rule if it needs one, then add its pages to `tests/fixtures/parity-baseline.json` (additions only: build, `summarize` each new page).
- **Status**: the Thai text was checked by the owner. The Simplified Chinese, Japanese and Korean text is an **unverified Claude draft**; have a native reader check it before relying on it. Translations do not update themselves: when an English page changes, its translations are stale until someone updates them.
- The language list and the palette toggle share one gear button at the end of the header (`partials/settings-menu.html`), a `<details>` disclosure, so they cost 44px and the header stays on one row down to a 360px phone. Below 900px its panel is anchored to the header row like the mobile nav (a right-anchored list ran 22px off a 390px screen). `theme.js` closes the header's menus on Escape and on a click elsewhere.

**Mini apps**: `content/apps/*.md` use `layouts/apps/single.html`. It renders `#app-root`, injects `data/<app_data>.yaml` as JSON (`partials/app-data.html`), and loads `assets/js/apps/<app_js>` (`partials/app-script.html`). `params.content_lang = 'th'` marks the mortgage page as Thai. Keep the mini-app URLs stable.

**Templates**:
- `layouts/_default/baseof.html` is the shared shell: skip link, header nav, theme toggle, coffee link, footer.
- `<title>` comes from `partials/page-title.html`, which uses `seo_title` when it is set.
- `layouts/index.html` is the homepage: hero, one alternating row per product, the mini-app list.
- `layouts/404.html` is the not-found page. It is `noindex`.
- `single.html` and `list.html` are generic fallbacks.

**SEO**: `layouts/partials/seo.html` emits the meta, Open Graph and Twitter tags.
- `partials/social-image.html` picks the share image. A bundle image in `images` is cropped to 1200×630 as PNG/JPEG, never WebP, because some scrapers reject WebP. Otherwise it uses the generated card from `partials/og-image.html`.
- `partials/structured-data.html` emits JSON-LD by page kind: `SoftwareApplication` for products, `WebSite`+`Person` for the home page, `CollectionPage` for `/apps/`, and `WebPage` otherwise.
- There are no ratings or reviews, so don't add them. Taxonomies and RSS are disabled (`disableKinds` in `hugo.toml`).

**`design/mha-redesign/`**: a standalone static prototype of the *previous* "Plus Ultra Paper" theme. It is not part of the build and no longer matches the site.

**Node permission model note**: `hugo.toml` disables `security.node.permissions`. Hugo 0.161+ invokes Node with `--permission`, which requires Node ≥22, so this keeps older Node working (e.g. Node 20 via Homebrew on macOS).
