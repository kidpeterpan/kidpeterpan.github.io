import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSite, pages } from './helpers/build.mjs';
import { attr, homePath, languages, page, read } from './helpers/i18n.mjs';

const BASE = 'https://kidpeterpan.github.io/';
const CHANNELS = [...read('data/channels.yaml').matchAll(/^ {2}url: (\S+)$/gm)].map((m) => m[1]);
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'g'))].map((m) => m[1]);
const meta = (html, key) => attr(tags(html, 'meta').find((a) => [attr(a, 'name'), attr(a, 'property')].includes(key)) ?? '', 'content');
const inSite = (url) => join(buildSite(), decodeURI(url.replace(BASE, '')));
// Width and height in the header of a PNG.
const pngSize = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

for (const { lang } of languages()) {
  test(`${lang}: title and description name the channel, Kid and Hana`, () => {
    const html = page(homePath(lang));
    const title = /<title>([^<]*)<\/title>/.exec(html)[1];
    const description = meta(html, 'description');
    for (const text of [title, description, meta(html, 'og:title'), meta(html, 'twitter:title')]) {
      for (const name of ['ไปเล่นตรงโน้นนะ', 'pailentongnonna']) assert.ok(text.includes(name), `"${text}" lacks ${name}`);
      assert.match(text, /คิดกับฮานะ|Kid.*Hana/);
    }
    assert.ok([...description].length <= 160 && !description.includes('…'), 'description is cut short');
  });

  test(`${lang}: the share picture is 1200 by 630`, () => {
    const html = page(homePath(lang));
    assert.match(meta(html, 'og:image'), /og-home/);
    assert.deepEqual(pngSize(inSite(meta(html, 'og:image'))), [1200, 630]);
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
  });

  test(`${lang}: search engines see one channel with four accounts`, () => {
    const graph = JSON.parse(/<script type=["']?application\/ld\+json["']?>([\s\S]*?)<\/script>/.exec(page(homePath(lang)))[1])['@graph'];
    const node = (type) => graph.find((n) => n['@type'] === type);
    const [site, channel, person] = ['WebSite', 'Organization', 'Person'].map(node);
    for (const n of [site, channel]) {
      assert.equal(n.name, 'ไปเล่นตรงโน้นนะ');
      assert.ok(n.alternateName.includes('pailentongnonna'));
      assert.equal(n.url, BASE);
    }
    assert.equal(site.publisher['@id'], `${BASE}#channel`);
    assert.equal(channel['@id'], `${BASE}#channel`);
    assert.equal(CHANNELS.length, 4);
    assert.deepEqual(channel.sameAs, CHANNELS);
    assert.ok(existsSync(inSite(channel.logo)), 'the logo is missing');
    assert.deepEqual(person.sameAs, ['https://github.com/kidpeterpan']);
  });
}

test('every page has one canonical address, its own, and is in a sitemap', () => {
  const index = readFileSync(join(buildSite(), 'sitemap.xml'), 'utf8');
  const listed = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .flatMap((m) => [...readFileSync(inSite(m[1]), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((u) => u[1]));
  for (const { path, html } of pages(buildSite()).filter((p) => !p.path.endsWith('/play/') && !p.path.endsWith('404.html'))) {
    const canonical = tags(html, 'link').filter((a) => attr(a, 'rel') === 'canonical').map((a) => attr(a, 'href'));
    assert.deepEqual(canonical, [BASE + path.slice(1)], path);
    assert.ok(listed.includes(canonical[0]), `${path} is in no sitemap`);
    assert.ok(!/noindex/.test(meta(html, 'robots') ?? ''), path);
    assert.ok(existsSync(inSite(meta(html, 'og:image'))), `${path}: no share picture`);
  }
});

test('the icons in the head exist', () => {
  const icons = tags(page('/'), 'link').filter((a) => /icon/.test(attr(a, 'rel')));
  assert.ok(icons.length >= 2);
  for (const a of icons) assert.ok(existsSync(join(buildSite(), attr(a, 'href'))), attr(a, 'href'));
});
