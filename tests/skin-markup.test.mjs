import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildSite, pages } from './helpers/build.mjs';

const built = () => pages(buildSite());
const page = (path) => {
  const found = built().find((p) => p.path === path);
  assert.ok(found, `page ${path} was not emitted`);
  return found.html;
};
// Hugo's minifier drops attribute quotes, so every attribute pattern accepts both forms.
const q = '["\']?';
const cls = (name) => new RegExp(`class=${q}[^"'>]*\\b${name}\\b`);
const count = (html, re) => (html.match(new RegExp(re.source, 'g')) || []).length;

test('shell: skip link, header, day and night switch, footer', () => {
  const html = page('/en/');
  assert.match(html, new RegExp(`<body><a class=${q}skip-link`), 'skip link must be the first thing in <body>');
  assert.equal(count(html, /<header\b/), 1);
  const header = html.match(/<header\b[\s\S]*?<\/header>/)[0];
  assert.match(header, cls('site-header'));
  const links = (nav) => [...nav.matchAll(/<a\b[^>]*>([^<]*)<\/a>/g)].map((m) => m[1]);
  const menu = header.match(new RegExp(`<nav class=${q}site-nav[\\s\\S]*?</nav>`))[0];
  assert.deepEqual(links(menu), ['Apps', 'Mini apps', 'Games'], 'the header has one link per kind of thing');
  assert.match(html, new RegExp(`id=${q}apps${q}[\\s>]`), 'the Apps link needs its target on the homepage');
  const toggle = header.match(/<button\b[^>]*theme-toggle[\s\S]*?<\/button>/);
  assert.ok(toggle, 'no theme toggle');
  assert.match(toggle[0], new RegExp(`aria-pressed=${q}false${q}`));
  assert.match(toggle[0], /Colors:/);
  assert.match(toggle[0], new RegExp(`class=${q}pal-name${q}[^>]*>Day<`));
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes('pailentongnonna'));
  for (const label of ['open-mtp-client', 'Inkbound', 'Mini apps', 'Games', 'GitHub']) assert.ok(footer.includes(label), `footer lacks ${label}`);
  assert.ok(footer.includes('Buy me a coffee'));
});

test('every aria-labelledby names an element of its page', () => {
  for (const { path, html } of built()) {
    for (const m of html.matchAll(/aria-labelledby=["']?([^"'\s>]+)/g)) {
      assert.match(html, new RegExp(`id=${q}${m[1]}${q}[\\s>]`), `${path}: nothing has the id ${m[1]}`);
    }
  }
});

test('no page shows markup as text', () => {
  for (const { path, html } of built()) assert.ok(!/&lt;(?:p|span|strong|h[1-6])\b/.test(html), `${path}: escaped markup`);
});

test('dark twins survive', () => {
  const html = page('/open-mtp-client/');
  assert.match(html, /shot-light/);
  assert.match(html, /shot-dark/);
  const css = readFileSync(new URL('../assets/css/main.css', import.meta.url), 'utf8');
  assert.ok(css.includes('html[data-theme="dark"] .shot-light { display: none; }'));
  assert.ok(css.includes('html:not([data-theme="dark"]) .shot-dark { display: none; }'));
});

test('a picture without a dark twin stays visible in dark mode', () => {
  for (const { path, html } of built()) {
    assert.equal(count(html, new RegExp(`<picture class=${q}shot-light`)), count(html, new RegExp(`<picture class=${q}shot-dark`)), `${path}: a .shot-light without its .shot-dark is hidden in dark mode`);
  }
});

for (const name of ['open-mtp-client', 'inkbound', 'chiaki-ngx']) {
  test(`product page ${name}: sections, one h1, faq and notice preserved`, () => {
    const html = page(`/${name}/`);
    const fm = readFileSync(new URL(`../content/${name}/index.md`, import.meta.url), 'utf8');
    assert.equal(count(html, /<h1\b/), 1);
    assert.match(html, new RegExp(`<section\\b[^>]*\\bget\\b[^>]*id=${q}get${q}`), 'the #get anchor is gone');
    // The mobile nav is also a <details>, so count only inside the FAQ.
    const faq = (html.match(/<section\b[^>]*id=["']?faq[\s\S]*?<\/section>/) || [''])[0];
    assert.equal(count(faq, /<details\b/), (fm.match(/^\[\[params\.faq\]\]/gm) || []).length, 'faq entries lost');
    assert.equal(/<aside\b[^>]*\bnotice\b/.test(html), /^\[params\.notice\]/m.test(fm), 'notice presence differs from front matter');
  });
}

test('mini apps and 404: app roots intact', () => {
  for (const path of ['/apps/mortgage/', '/apps/opencode-go/']) {
    const shell = page(path).match(/<section\b[^>]*\bapp-shell\b[\s\S]*?<\/section>/);
    assert.ok(shell, `${path}: no .app-shell`);
    assert.match(shell[0], new RegExp(`id=${q}app-root${q}`), `${path}: #app-root is not inside the card`);
  }
  assert.match(page('/apps/mortgage/'), /app-shell["'][^>]*lang=["']?th/);
  assert.equal(count(page('/apps/'), /<a\b[^>]*\bapp-card\b/), 2, '/apps/ lost an app card');
  assert.match(page('/404.html'), /noindex/);
});
