# pan-tuber theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the site into the home of ไปเล่นตรงโน้นนะ (pailentongnonna), with Kid and Hana in front, in the pan-tuber look, without breaking a live URL.

**Architecture:** Thai becomes Hugo's default language, and the English files stay the source of every fact the translations share. The look changes through the tokens and primitives in `main.css`. The four channels and the clips each come from one data file.

**Tech Stack:** Hugo (extended), plain CSS through `css.TailwindCSS`, Node's test runner.

**Spec:** `docs/superpowers/specs/2026-12-25-pan-tuber-theme-design.md`

## Global Constraints

- Channel names, exactly: `ไปเล่นตรงโน้นนะ` and `pailentongnonna`. Characters: `คิด` / `Kid`, `ฮานะ` / `Hana`.
- Channel URLs, exactly: `https://www.youtube.com/@pailentongnonna`, `https://www.tiktok.com/@pailentongnonna`, `https://www.facebook.com/pailentongnonna`, `https://x.com/pailentongnonna`.
- Every URL live at `816b210` answers after the change. `/` turns Thai, the English home is `/en/`, `/th/` forwards to `/`. `/th/404.html` may go: GitHub Pages never served it.
- `hugo --minify` finishes with zero warnings. `npm test` passes after every task.
- No new dependency, no embedded player, no follower count.
- Colours and fonts are tokens in `main.css`. The old alias tokens stay, because the mini apps read them.
- Text contrast is at least 4.5:1 and edges 3:1 in both themes; controls are 44px; the focus ring is 3px.
- `static/games/*/play/` is not touched. No personal path or address in a file or in picture metadata.

## Review Focus

- An old `/th/` link: it lands on the Thai front page. Task 1.
- JavaScript off: the signpost, the clips and the menus still work. Task 4.
- A clip added without a picture: the card shows its title and link, and the build does not fail. Task 4.
- Dark mode: Kid and Hana, drawn with black lines and black hair, stay visible. Tasks 2 and 3.
- A 320px phone, and a long translated label: no sideways scroll and no cut text on a board. Task 4.

---

### Task 1: Thai on `/`, nothing else changes

**Files:**
- Modify: `hugo.toml`; front matter of `content/apps/*.md`, `content/games/**/*.md`, `content/<product>/index.md`, `content/<product>/index.th.md`
- Create: `layouts/partials/english-site.html`
- Modify: `layouts/partials/{product-params,nav-links,seo}.html`, `layouts/index.html`, `layouts/404.html`, `layouts/_default/{single,list}.html`, `layouts/{apps,games}/list.html`
- Test: `tests/helpers/i18n.mjs`, `tests/i18n.test.mjs`, `tests/i18n-switcher.test.mjs`, `tests/games.test.mjs`, `tests/skin-markup.test.mjs`, `tests/fixtures/parity-baseline.json`

**Interfaces:**
- Produces: `partial "english-site.html"` returns the English `Site`, the owner of version numbers, links and the English-only sections. `hugo.Sites.Default` now means Thai.
- Produces, in `tests/helpers/i18n.mjs`: `homePath(lang)`, `productPath(lang, name)`, `notFoundPath(lang)`. They replace `prefix(lang)`.

- [ ] Rewrite the helpers and the language tests for the new addresses. New assertions: `/` has `<html lang=th-TH>`; `/en/` exists; `/th/` is a refresh stub to `/`; `x-default` of the home is `/en/` and of a product its English page; every path of the old baseline still exists or is a stub, `/th/404.html` excepted.
- [ ] Run `npm test`: the new assertions fail.
- [ ] Make Thai the default language; mount `content` with `sites.matrix` languages `['en']` so files without a suffix stay English; pin the English and Thai URLs with `url`.
- [ ] Point every "facts" lookup at `english-site.html`, and every home or product link at the page's own `RelPermalink`.
- [ ] `npm test` passes. Compare the build with a build of `816b210`: same h1 and `<main>` links on every page that is not a home page.
- [ ] Commit.

### Task 2: Pictures of Kid and Hana

**Files:**
- Create: `assets/images/cast/*.png` (hero pair, one portrait each), `assets/images/clips/<youtube id>.jpg`, `assets/images/og-home.png`
- Modify: `assets/images/og-base.png`, `static/favicon.svg` (replaced by the new icon files)

**Interfaces:**
- Produces: `images/cast/hero.png` (both, transparent, feet on one line), `images/cast/kid.png`, `images/cast/hana.png`.

- [ ] Render from the existing 3D models with their own materials: Kid in the yellow hoodie pointing right, Hana in the kimono waving.
- [ ] Compose the 1200×630 share picture with both names, and the icon.
- [ ] Strip metadata and search every new file for a user name or address: nothing found.
- [ ] Look at each picture on `#e9eef4` and on the dark page colour.
- [ ] Commit.

### Task 3: The look, on every page

**Files:**
- Modify: `assets/css/main.css`, `layouts/_default/baseof.html`, `layouts/partials/window-bar.html`, `static/js/theme.js`, the palette names in `i18n/*.toml`
- Test: `tests/skin-tokens.test.mjs`, `tests/skin-markup.test.mjs`, `tests/i18n-typography.test.mjs`, `tests/i18n-switcher.test.mjs`

**Interfaces:**
- Produces, as tokens: `--page`, `--paper`, `--face`, `--pressed`, `--ink`, `--muted`, `--line`, `--edge`, `--accent`, `--button`, `--button-ink`, `--sky`, `--ground`, `--wood`, `--wood-ink`, `--font-chrome` (Mali first).

- [ ] Rewrite the palette test for the new pairs, adding `button-ink` on `button` and `wood-ink` on `wood`; the font test asks for Mali first in `--font-chrome`.
- [ ] Run it: it fails.
- [ ] Change the tokens; replace the two-tone bevel by one `--edge` line; make the window bar the card's heading, visible only when it is a real `h2`.
- [ ] `npm test` passes; every page kind looks right in both themes at 390px and 1280px.
- [ ] Commit.

### Task 4: The front page

**Files:**
- Create: `data/channels.yaml`, `data/clips.yaml`, `layouts/partials/{signpost,clip-list,cast,follow}.html`
- Modify: `layouts/index.html`, `layouts/_default/baseof.html` (brand, footer), `i18n/*.toml`, `content/_index*.md`, `assets/css/main.css`
- Test: `tests/home.test.mjs` (new), `tests/skin-markup.test.mjs`, `tests/fixtures/parity-baseline.json`

**Interfaces:**
- `data/channels.yaml`: list of `{ name, url }`, in page order. `data/clips.yaml`: list of `{ id, title }`, newest first; `id` is the YouTube id.
- A clip's picture is `assets/images/clips/<id>.jpg` when it exists, else YouTube's own picture fetched while building, else none.

- [ ] Write `tests/home.test.mjs`, for all five homes: both spellings and both characters appear in `<main>`; the hero holds the four exact URLs in order, each an `<a>` with text and `rel=me`; the main button opens the YouTube channel; every clip of the data file links to `https://www.youtube.com/shorts/<id>`; the order of sections is hero, clips, cast, games, apps; the footer of every page holds the four URLs.
- [ ] Run it: it fails.
- [ ] Build the sections in that order.
- [ ] Try a clip with an unknown id: the page builds, and the card has a title and a link.
- [ ] `npm test` passes; no sideways scroll at 320px in any language.
- [ ] Commit.

### Task 5: Search and sharing

**Files:**
- Modify: `hugo.toml` (`title`, `siteTitleFull`, `description`), `content/_index*.md`, `layouts/partials/{seo,structured-data,social-image,og-image}.html`, `layouts/_default/baseof.html` (icons)
- Test: `tests/seo.test.mjs` (new)

**Interfaces:**
- JSON-LD ids: `https://kidpeterpan.github.io/#website`, `#channel` (Organization), `#person`.

- [ ] Write `tests/seo.test.mjs`: on every home the title and the description hold both spellings, the description is at most 160 characters, `og:image` is 1200×630, `WebSite.publisher` is `#channel`, `Organization.sameAs` equals the four URLs, `Person.sameAs` is only GitHub; every indexable page has exactly one canonical, equal to its own address, and is in the sitemap; the icon files exist.
- [ ] Run it: it fails.
- [ ] Write the tags.
- [ ] `npm test` passes.
- [ ] Commit.

### Task 6: Documents and the final look

**Files:**
- Modify: `CLAUDE.md`, `README.md`

- [ ] Rewrite the parts on the look, the languages, the front page and the data files.
- [ ] Production build into another folder; compare its URLs with the live site's.
- [ ] Look at every page kind in both themes, at 320, 390 and 1280px; walk the header menus and the signpost by keyboard; check with reduced motion and with JavaScript off.
- [ ] Commit. Show the owner a preview, and ask before any push.
