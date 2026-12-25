import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, pages } from './helpers/build.mjs';
import { attr, homePath, languages, page, read } from './helpers/i18n.mjs';

const CHANNELS = [
  ['YouTube', 'https://www.youtube.com/@pailentongnonna'],
  ['TikTok', 'https://www.tiktok.com/@pailentongnonna'],
  ['Facebook', 'https://www.facebook.com/pailentongnonna'],
  ['X', 'https://x.com/pailentongnonna'],
];
const clips = [...read('data/clips.yaml').matchAll(/^- id: (\S+)\n {2}title: "(.*)"$/gm)].map((m) => ({ id: m[1], title: m[2] }));

const text = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const anchors = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ href: attr(m[1], 'href'), rel: attr(m[1], 'rel') ?? '', label: text(m[2]) }));
const part = (html, open, close) => (html.match(new RegExp(`${open}[\\s\\S]*?${close}`)) ?? [''])[0];
const section = (html, name) => part(html, `<section class=["']?${name}\\b`, '</section>');

for (const { lang } of languages()) {
  test(`${lang}: the front page names the channel, Kid and Hana`, () => {
    const main = part(page(homePath(lang)), '<main', '</main>');
    const h1 = main.match(/<h1\b[\s\S]*?<\/h1>/g);
    assert.equal(h1.length, 1);
    assert.equal(text(h1[0]), 'ไปเล่นตรงโน้นนะ pailentongnonna');
    for (const name of ['คิด', 'ฮานะ', 'Kid', 'Hana']) assert.ok(text(main).includes(name), `no ${name}`);
  });

  test(`${lang}: the signpost has the four channels, and the main button opens YouTube`, () => {
    const hero = section(page(homePath(lang)), 'hero');
    const post = anchors(part(hero, '<nav class=["\']?signpost', '</nav>'));
    assert.deepEqual(post.map((a) => [a.label, a.href]), CHANNELS);
    for (const a of post) assert.match(a.rel, /\bme\b/, a.label);
    assert.equal(anchors(hero)[0].href, CHANNELS[0][1]);
    assert.match(hero, /fetchpriority=["']?high/, 'Kid and Hana are the first picture to load');
  });

  test(`${lang}: sections in order, each clip linked`, () => {
    const html = page(homePath(lang));
    const order = [...html.matchAll(/<section\b([^>]*)>/g)].map((m) => attr(m[1], 'class'));
    assert.deepEqual(order, ['hero', 'clips', 'meet', 'games', 'apps', 'mini-apps', 'follow']);
    assert.ok(clips.length >= 2, 'data/clips.yaml was not understood');
    const list = anchors(part(html, '<ul class=["\']?clip-list', '</ul>'));
    assert.deepEqual(list.map((a) => [a.label, a.href]), clips.map((c) => [c.title, `https://www.youtube.com/shorts/${c.id}`]));
  });
}

test('every page ends with the four channels', () => {
  for (const { path, html } of pages(buildSite()).filter((p) => !p.path.endsWith('/play/'))) {
    const follow = anchors(part(html, '<section class=["\']?follow', '</section>'));
    assert.deepEqual(follow.map((a) => [a.label, a.href]), CHANNELS, path);
  }
});
