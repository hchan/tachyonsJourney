---
id: T-0816
title: ch10 story data, Redshift Ruler game and bonus (draft for owner)
kind: content
status: ready
chapter: ch10
parent: T-0812
priority: high
size: M
model: sonnet
depends: [T-0813, T-0814, T-0815]
files: [src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch10-the-runaway-galaxies.test.ts, src/story/chapters/bonus-games.test.ts, src/game/scenes/minigameMap.ts, src/game/scenes/minigameMap.test.ts, src/game/ui/ChapterSelectPanel.test.ts]
---
## Goal
Replace the placeholder with the beat outline in the epic T-0812 (copy its lines, facts and tags exactly). All text is draft for owner.
- `status: 'draft'`, title `The Runaway Galaxies`, era `1920s on Earth, and light from far galaxies`, scienceTopics Redshift, Expanding universe, Hubble-Lemaître law, Infrared light, Cosmic microwave background; art `{ backdrop: 'redshift-field', props: [], cast: ['tachyon'] }`; speaker id `ingrid`.
- miniGame `ch10.game`, family `redshift-sort`: mission "Help Ingrid line up the galaxies, from nearest to furthest."; howToPlay "Drag a galaxy card, or tap it and use the Left and Right arrow keys. Put the nearest galaxy first, then press Check."; hint "Look where each line sits. Less slide towards red usually means a nearer galaxy. You can try again as often as you like."; tip `ch10.tip.ruler` "A ruler made of light" (established): "Astronomers cannot pace out the distance to a galaxy. Instead they measure how far its light has stretched. More stretch usually means further away."
- extraMiniGames `ch10.redshift` (same family and howToPlay): mission "Sort a new sky of runaway galaxies, nearest to furthest."; hint "Start with the line nearest the violet end. You can try again as often as you like."; tip `ch10.tip.hydrogen` "Hydrogen's fingerprint" (established): "Hydrogen gives out light at a few exact colours, like a fingerprint. When those colours arrive shifted, astronomers know the light has been stretched."
- Map `'ch10.game': SceneKey.Redshift`; add ch10 to `BONUS` in bonus-games.test.ts.
## Acceptance
- [ ] New ch10-the-runaway-galaxies.test.ts fails first; checks status draft, family redshift-sort, at least 6 facts each with a valid tag including one what-if, `ingrid` speaks, a story step follows the game step, and `bonusGames(CHAPTERS, ['ch10-the-runaway-galaxies'])` lists an unlocked `ch10.redshift`.
- [ ] The story lint test passes with no new KNOWN entries. `corepack pnpm gate` exits 0.
## Notes / DO NOT
T-0815's builder saw minigameMap.test.ts, ChapterSelectPanel.test.ts, chapterFlow.test.ts (2 tests) and gameTips.test.ts fail for a bare draft ch10 with no steps, art or tip. Full data should make them pass; if one still fails, fix the test only if its check is placeholder-specific, otherwise fix the data.
Never `approved`. Never write "CMB" or "JWST". Do not say the background light is infrared. Chapter id unchanged. Main session runs science-fact-checker and dialogue-tone-editor afterwards.
