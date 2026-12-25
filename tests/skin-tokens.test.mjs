import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/main.css', import.meta.url), 'utf8');

// Returns the body of the first block whose header matches `header`, using brace matching.
function block(source, header) {
  const start = source.indexOf(header);
  if (start === -1) return null;
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}' && --depth === 0) return source.slice(open + 1, i);
  }
  return null;
}

function tokens(body) {
  const map = {};
  for (const m of body.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) map[m[1]] = m[2];
  return map;
}

const light = tokens(block(css, ':root {') ?? '');
const dark = { ...light, ...tokens(block(css, 'html[data-theme="dark"] {') ?? '') };

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT_PAIRS = [
  ...['ink', 'muted', 'accent'].flatMap((fg) => ['page', 'paper', 'face'].map((bg) => [fg, bg])),
  ...['pressed', 'sky', 'ground', 'kid', 'hana'].map((bg) => ['ink', bg]),
  ['danger', 'paper'], ['danger', 'face'], ['button-ink', 'button'], ['wood-ink', 'wood'],
];
// Borders, and the focus ring wherever a control can stand.
const EDGE_PAIRS = [
  ...['page', 'paper', 'face'].map((bg) => ['edge', bg]),
  ...['page', 'paper', 'sky', 'ground'].map((bg) => ['accent', bg]),
];

for (const [name, theme] of [['Day', light], ['Night', dark]]) {
  test(`palette contrast meets AA: ${name}`, () => {
    for (const [fg, bg] of TEXT_PAIRS) {
      assert.ok(theme[fg] && theme[bg], `missing token --${fg} or --${bg}`);
      const r = ratio(theme[fg], theme[bg]);
      assert.ok(r >= 4.5, `--${fg} on --${bg} is ${r.toFixed(2)}:1, needs 4.5`);
    }
    for (const [fg, bg] of EDGE_PAIRS) {
      assert.ok(theme[fg] && theme[bg], `missing token --${fg} or --${bg}`);
      const r = ratio(theme[fg], theme[bg]);
      assert.ok(r >= 3, `--${fg} on --${bg} is ${r.toFixed(2)}:1, needs 3`);
    }
  });
}

test('nothing waits for a script to appear, and motion asks first', () => {
  assert.ok(!/\.reveal|anim-pre/.test(css), 'a rule hides content until a script runs');
  const noPref = block(css, '@media (prefers-reduced-motion: no-preference)') ?? '';
  const animations = (source) => (source.match(/animation:/g) ?? []).length;
  assert.equal(animations(css), animations(noPref), 'an animation runs outside prefers-reduced-motion: no-preference');
});

test("the channel's name is plain dark text for high contrast and forced colors", () => {
  for (const query of ['@media (prefers-contrast: more)', '@media (forced-colors: active)']) {
    assert.match(block(css, query) ?? '', /\.show-name\s*\{[^}]*-webkit-text-stroke:\s*0/, query);
  }
});

// ---- review fixes (final review) ----

const tabletBlock = block(css, '@media (max-width: 900px) {\n  .site-nav { display: none; }') ?? '';
const phoneBlock = block(css, '@media (max-width: 480px) {\n  /* The header scrolls') ?? '';

test('mobile menu panel is anchored to the header, not to the menu button', () => {
  // Anchored to the button, the panel hung 91px off a 390px phone and 158px off a wrapped 481px header.
  assert.match(tabletBlock, /\.nav-mobile\s*\{[^}]*position:\s*static/, 'at <=900px .nav-mobile must be position:static');
  assert.match(tabletBlock, /\.site-header \.wrap\s*\{[^}]*position:\s*relative/);
  assert.match(tabletBlock, /\.nav-mobile nav\s*\{[^}]*right:\s*var\(--gutter\)[^}]*z-index:\s*6/, 'panel must paint above later positioned parts');
  assert.match(phoneBlock, /\.nav-mobile nav\s*\{[^}]*left:\s*var\(--gutter\)/, 'on phones the panel spans gutter to gutter (right comes from the <=900px rule)');
});

test('a long heading wraps inside its card', () => {
  assert.match(css, /\.card-title\s*\{[^}]*overflow-wrap:\s*anywhere/);
});

test('forced-colors keeps hover and current-page cues', () => {
  const body = block(css, '@media (forced-colors: active)') ?? '';
  assert.match(body, /:hover[^{]*\{[^}]*background:\s*Highlight/);
  assert.match(body, /aria-current="page"[^{]*\{[^}]*(text-decoration:\s*underline|border-width)/);
});

test('headings, buttons and the signpost ask for Mali first', () => {
  assert.match(block(css, ':root {') ?? '', /--font-display:\s*"Mali"/);
  for (const sel of [':is(h1, h2, h3)', '.btn,', '.brand {', '.signpost a {', '.route {']) {
    const i = css.indexOf(sel);
    assert.ok(i > -1, `selector ${sel} not found`);
    assert.match(css.slice(i, css.indexOf('}', i)), /font-display/, `${sel} must use var(--font-display)`);
  }
});

test('the header wraps at every width instead of overflowing', () => {
  const i = css.indexOf('.site-header .wrap {');
  assert.ok(i > -1);
  assert.match(css.slice(i, css.indexOf('}', i)), /flex-wrap:\s*wrap/, 'the header row must be allowed to wrap above 480px too');
});
