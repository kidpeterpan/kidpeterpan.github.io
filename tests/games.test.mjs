import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite, pages } from './helpers/build.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const GAMES = readdirSync(join(root, 'content/games'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const q = '["\']?';
const page = (path) => {
  const found = pages(buildSite()).find((p) => p.path === path);
  assert.ok(found, `page ${path} was not emitted`);
  return found.html;
};

test('every game is on /games/ and on the homepage', () => {
  assert.ok(GAMES.length > 0);
  for (const path of ['/', '/en/', '/games/']) for (const name of GAMES) assert.match(page(path), new RegExp(`href=${q}/games/${name}/`), `${path} lacks ${name}`);
});

for (const name of GAMES) {
  test(`${name}: the play button opens a build that is there and does not leave its folder`, () => {
    const html = page(`/games/${name}/`);
    assert.match(html, new RegExp(`<a class=${q}btn${q} href=${q}/games/${name}/play/`));
    assert.match(html, /"@type":"VideoGame"/);
    const dir = join(buildSite(), 'games', name, 'play');
    const index = readFileSync(join(dir, 'index.html'), 'utf8');
    const files = [...index.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^(?:data:|https?:)/.test(f));
    assert.ok(files.length > 0);
    for (const file of files) {
      assert.ok(!file.startsWith('/'), `${file}: build the game with relative paths (vite build --base ./)`);
      assert.ok(existsSync(join(dir, file)), `${file} is missing from static/games/${name}/play/`);
    }
  });
}
