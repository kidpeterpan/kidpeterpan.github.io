import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite, pages, summarize } from './helpers/build.mjs';
import { PRODUCTS, homePath, languages, notFoundPath, page, productPath, q, read } from './helpers/i18n.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
// Keys that live only in the English file (spec: Global Constraints).
const NEUTRAL = ['version', 'repo_url', 'license', 'license_url', 'os', 'category', 'order', 'images', 'hero_image', 'icon', 'cta_kind'];
// Keys a translated file must carry whenever the English file has them.
const TRANSLATABLE = ['title', 'description', 'date', 'layout', 'seo_title', 'eyebrow', 'tagline', 'card_pitch', 'route_from', 'route_to', 'hero_alt', 'hero_caption', 'requirements', 'steps', 'notice', 'faq', 'cta', 'cta_secondary'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const others = () => languages().filter((l) => l.lang !== 'en');

// The pages every language has.
const pagesOf = (lang) => [homePath(lang), notFoundPath(lang), ...PRODUCTS.map((n) => productPath(lang, n))];
const isHome = (lang, href) => href.split('#')[0] === homePath(lang);

// Flat `key = "value"` files only; see the plan's Task 1 interface.
export function i18nKeys(lang) {
  const file = join(root, 'i18n', `${lang}.toml`);
  assert.ok(existsSync(file), `i18n/${lang}.toml is missing`);
  return [...readFileSync(file, 'utf8').matchAll(/^([a-z0-9_]+)\s*=/gm)].map((m) => m[1]);
}

// Keys of a TOML front matter: `key =` lines plus [params.x] / [[params.x]] table names.
function frontMatterKeys(rel) {
  const fm = read(rel).split('+++')[1] || '';
  const keys = new Set();
  let inTable = false;
  for (const line of fm.split('\n')) {
    const table = /^\[\[?params\.([a-z_]+)\]\]?\s*$/.exec(line);
    if (table) { keys.add(table[1]); inTable = true; continue; }
    if (/^\[params\]\s*$/.test(line)) continue;
    if (/^\[/.test(line)) { inTable = true; continue; }
    const kv = /^([a-z_]+)\s*=/.exec(line);
    if (kv && !inTable) keys.add(kv[1]);
  }
  return { keys, text: fm };
}

const metaContent = (html, prop) => (new RegExp(`<meta property=${q}${prop}${q} content=${q}([^"'>]+)`).exec(html) || [])[1];

test('every i18n key used by a template exists in en.toml', () => {
  const used = new Set();
  for (const file of walk(join(root, 'layouts')).filter((f) => f.endsWith('.html'))) {
    for (const m of readFileSync(file, 'utf8').matchAll(/\bi18n\s+"([a-z0-9_]+)"/g)) used.add(m[1]);
  }
  assert.ok(used.size >= 25, `only ${used.size} i18n keys found in templates; the scan or the extraction is incomplete`);
  const have = new Set(i18nKeys('en'));
  assert.deepEqual([...used].filter((k) => !have.has(k)), [], 'keys used in templates but missing from en.toml');
});

test('hugo.toml languages and i18n files are the same set, Thai first', () => {
  const langs = languages();
  assert.deepEqual(langs[0] && langs[0].lang, 'th', 'Thai, the default language, must be the first one');
  for (const l of langs) assert.ok(l.locale && l.name, `${l.lang}: locale and label are required`);
  const files = readdirSync(join(root, 'i18n')).filter((f) => f.endsWith('.toml')).map((f) => f.replace(/\.toml$/, ''));
  assert.deepEqual(files.sort(), langs.map((l) => l.lang).sort());
});

test('Thai is the front page, and the old Thai address forwards to it', () => {
  assert.match(page('/'), new RegExp(`<html[^>]*\\blang=${q}th-TH${q}[\\s>]`));
  const stub = readFileSync(join(buildSite(), 'th/index.html'), 'utf8');
  assert.match(stub, /http-equiv=["']?refresh["']? content=["']0; url=https:\/\/kidpeterpan\.github\.io\/["']/);
});

test('English pages other than the home keep the addresses they always had', () => {
  const underEn = pages(buildSite()).map((p) => p.path).filter((p) => p.startsWith('/en/'));
  assert.deepEqual(underEn, ['/en/', '/en/404.html'], 'a page landed under /en/: give it a `url` in its front matter');
});

test('x-default names the English version of a page', () => {
  const xDefault = (path) => (new RegExp(`hreflang=${q}x-default${q} href=${q}https://kidpeterpan\\.github\\.io([^"'\\s>]+)`).exec(page(path)) || [])[1];
  for (const { lang } of languages()) {
    assert.equal(xDefault(homePath(lang)), '/en/', `${lang}: home`);
    for (const name of PRODUCTS) assert.equal(xDefault(productPath(lang, name)), `/${name}/`, `${lang}: ${name}`);
  }
});

test('internal links stay in the language of the page (the mini apps and games are English only)', () => {
  const englishOnly = pages(buildSite()).map((p) => p.path).filter((p) => p.startsWith('/apps/') || (p.startsWith('/games/') && !p.endsWith('/play/')));
  assert.ok(englishOnly.length > 4);
  const cases = languages().flatMap(({ lang }) => pagesOf(lang).map((path) => [lang, path])).concat(englishOnly.map((path) => ['en', path]));
  for (const [lang, path] of cases) {
    const html = page(path).replace(/<nav[^>]*\blang-switch\b[\s\S]*?<\/nav>/g, '');
    const scoped = ['header', 'main', 'footer'].map((tag) => (html.match(new RegExp(`<${tag}\\b[\\s\\S]*?</${tag}>`)) || [''])[0]).join('\n');
    const hrefs = [...scoped.matchAll(/\bhref=(?:"([^"]*)"|([^\s>]+))/g)].map((m) => m[1] ?? m[2]).filter((h) => h.startsWith('/') && !h.startsWith('//'));
    const own = (h) => isHome(lang, h) || PRODUCTS.some((n) => h.startsWith(productPath(lang, n)));
    const stray = hrefs.filter((h) => !own(h) && !h.startsWith('/apps/') && !h.startsWith('/games/'));
    assert.deepEqual(stray, [], `${path}: links that leave the language`);
  }
});

for (const { lang, locale } of others()) {
  test(`i18n keys are complete: ${lang}`, () => {
    const en = new Set(i18nKeys('en'));
    const got = new Set(i18nKeys(lang));
    assert.deepEqual([...en].filter((k) => !got.has(k)), [], `${lang}: keys missing`);
    assert.deepEqual([...got].filter((k) => !en.has(k)), [], `${lang}: extra keys`);
  });

  test(`${lang}: the expected pages exist, /apps/ and /games/ are not translated`, () => {
    const paths = pages(buildSite()).map((p) => p.path);
    for (const p of pagesOf(lang)) assert.ok(paths.includes(p), `${p} was not emitted`);
    assert.deepEqual(paths.filter((p) => p.startsWith(`/${lang}/apps`) || p.startsWith(`/${lang}/games`)), []);
  });

  for (const path of [homePath(lang), ...PRODUCTS.map((n) => productPath(lang, n))]) {
    test(`${path}: html lang, hreflang set, og:locale:alternate`, () => {
      const html = page(path);
      assert.match(html, new RegExp(`<html[^>]*\\blang=${q}${locale}${q}[\\s>]`));
      for (const l of languages()) assert.match(html, new RegExp(`hreflang=${q}${l.locale}${q}`), `no hreflang for ${l.locale}`);
      assert.match(html, /property=["']?og:locale:alternate/);
      assert.match(html, new RegExp(`property=${q}og:locale${q} content=${q}${locale.replace('-', '_')}${q}`));
    });
  }

  test(`${lang}: <main> links equal English once the language is removed`, () => {
    // The same link on two languages' pages, written the same way.
    const neutral = (l, href) => {
      if (isHome(l, href)) return href.replace(homePath(l), '~/');
      const name = PRODUCTS.find((n) => href.startsWith(productPath(l, n)));
      return name ? href.replace(productPath(l, name), `~/${name}/`) : href;
    };
    const links = (l, path) => summarize(page(path)).hrefs.map((h) => neutral(l, h)).sort();
    for (const [i, path] of pagesOf(lang).entries()) assert.deepEqual(links(lang, path), links('en', pagesOf('en')[i]), `${path}: links differ from English`);
  });

  test(`${lang}: the English mini apps and games keep lang on the homepage`, () => {
    const html = page(homePath(lang));
    // Words written for this language stand alone; the English ones say that they are English.
    for (const [file, path, tag] of [
      ['content/games/tuk-888/index.md', '/games/tuk-888/', 'p'],
      ['content/games/lane-man/index.md', '/games/lane-man/', 'p'],
      ['content/apps/opencode-go.md', '/apps/opencode-go/', 'span'],
    ]) {
      const card = html.match(new RegExp(`<a href=${q}${path}${q}>[\\s\\S]*?</a>`));
      assert.ok(card, `no card for ${path}`);
      const own = new RegExp(`\\b${lang}\\s*=\\s*'`).test(read(file));
      assert.equal(new RegExp(`<${tag} lang=${q}en-US${q}>`).test(card[0]), !own, `${path}: lang of the text`);
    }
  });

  for (const name of PRODUCTS) {
    test(`${lang}/${name}: og:image is the screenshot and the version follows English`, () => {
      const en = read(`content/${name}/index.md`);
      const image = /images\s*=\s*\['([^']+)'\]/.exec(en)[1].replace(/\.[a-z]+$/, '');
      const version = /^version\s*=\s*'([^']+)'/m.exec(en)[1];
      const html = page(productPath(lang, name));
      assert.ok((metaContent(html, 'og:image') || '').includes(image), `og:image should come from ${image}`);
      assert.match(html, new RegExp(`class=${q}version${q}[^>]*>${version.replace(/\./g, '\\.')}<`));
    });

    test(`content/${name}/index.${lang}.md: only translatable fields, none forgotten`, () => {
      const en = frontMatterKeys(`content/${name}/index.md`);
      const tr = frontMatterKeys(`content/${name}/index.${lang}.md`);
      assert.deepEqual(NEUTRAL.filter((k) => tr.keys.has(k)), [], 'language-neutral keys belong in the English file');
      // Hugo would put a Thai page at the root, so a Thai file pins the page's own address and nothing else.
      const urls = [...tr.text.matchAll(/^\s*url\s*=\s*(.*)$/gm)].map((m) => m[1]);
      assert.deepEqual(urls, lang === 'th' ? [`'/th/${name}/'`] : [], 'other urls belong in the English file');
      assert.deepEqual(TRANSLATABLE.filter((k) => en.keys.has(k) && !tr.keys.has(k)), [], 'translatable keys the English file has but this one lacks');
      const faq = (t) => (t.match(/^\[\[params\.faq\]\]/gm) || []).length;
      assert.equal(faq(tr.text), faq(en.text), 'faq entry count differs from English');
    });
  }
}
