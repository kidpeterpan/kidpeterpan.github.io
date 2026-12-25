# pan-tuber theme: design

Date: 2026-12-25. Status: approved by the owner in chat, with Thai as the front page.

## Intent

The site becomes the home of the Thai channel **ไปเล่นตรงโน้นนะ (pailentongnonna)**, starring Kid (คิด) and Hana (ฮานะ). Someone who searches for the channel, or who taps the link in a bio, should see at once who the two are and be able to follow them. The free apps and the games stay, as the supporting cast.

## Goals

- The channel name in both spellings, and both characters, are the first thing on the front page.
- The four channels are one tap away: YouTube, TikTok, Facebook, X.
- Search engines can tell that this site and the four channels are one brand.
- The whole site wears the pan-tuber look, in light and dark.
- Every page that is live today keeps its URL.

## Non-goals

- A page per clip with a transcript. It would help search, and it is offered for a later round.
- Embedded players, follower counts, a feed that updates by itself.
- Changes to what the mini apps and the games do.

## Anti-goals

- Another look for Kid and Hana. They stay as drawn: chibi, flat colours, thick black outline.
- A broken link from the live site.
- Channel links in the header. It stays short: Apps, Mini apps, Games, coffee, settings.
- Claims about the two characters that no clip or game supports.

## Constraints

- Constitution v2.0.0: simplicity first, all colours and fonts as tokens in `main.css`, both themes, keyboard and screen-reader support, no new dependencies.
- `hugo --minify` finishes with zero warnings and `npm test` passes.
- A release of an app stays a one-line edit of `version` in the English file.
- The game builds are not touched.

## Approaches

**Where Thai lives.** Picked: Thai becomes the default language, so `/` is Thai, the English home moves to `/en/`, and `/th/` forwards to `/`. The other choice was to keep English at `/` and put `/th/` in the bios. That moves nothing, but the short address would greet a Thai audience in English.

**How to change the look.** Picked: replace the window markup by one `.card`, and keep the mini apps' own rules and class names. Keeping `.win`/`.out`/`.in` (the first idea) would have left a desktop metaphor in every template that nothing on the page shows any more.

**Clips.** Picked: a picture and a title that link to YouTube, from one data file. An embedded player would load third-party code on the front page and keep the view off the channel's own page.

## Decisions

**Home, from top to bottom**

1. Hero: the name in both spellings, a short pitch, Kid and Hana, one main button (watch on YouTube), and the signpost.
2. Latest clips, linking to YouTube.
3. Meet Kid and Hana.
4. Games.
5. Free apps and mini apps.
6. Follow: the four channels again.

**The signpost** is the one bold element: a wooden post whose arrow boards point "over there" (ตรงโน้น). Each board is a real link to one channel.

**Look.** Pale denim page, white cards, the yellow of Kid's hoodie on the main button only, a thick near-black line around things as in the drawings. Headings use Mali, the font of the clips' subtitles. Dark mode is a denim night.

| Role | Light | Dark |
|---|---|---|
| Page | `#e9eef4` | `#1b2430` |
| Card | `#ffffff` | `#243040` |
| Text | `#1b2430` | `#eef2f7` |
| Links and focus | `#3e5f8c` | a light denim |
| Main button | `#f2b84b` with `#1a1a1e` | the same |

**Names.** The site and the organisation are ไปเล่นตรงโน้นนะ, also known as pailentongnonna. kidpeterpan stays the name of the person who makes the apps.

**One source for the channels.** The hero, the footer, the follow section and the structured data read the same list.

**Languages.** All five home pages carry the channel name, both characters and the four channels.

## Left to the builder

Exact spacing, type scale and board angles; the poses, rendered from the existing 3D models; how the English facts are looked up once Thai is the default language; which tests to rewrite, as long as each rule they protect is still protected.
