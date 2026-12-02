---
id: T-0916
title: ch05 zone edges say why: water boils or freezes
kind: feature
status: ready
chapter: ch05
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/zone.ts, src/core/zone.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
README (~:98-100): too close to the star water boils away, too far it freezes. `src/core/zone.ts` (~:163-164) only says "Too hot!" / "Too cold!". For the ch05 band mode, change these to water-state lines (e.g. "Too hot! The water boils away." / "Too cold! The water freezes.") and add a simple shape cue (e.g. steam puffs vs ice marks, static under reduced motion). Check the ch07 push mode, which shares the text, still reads sensibly; keep its wording if water does not fit it. Lines "draft for owner", ≤ 25 words.
## Acceptance
- [ ] Tests (fail first): ch05 edge lines mention water boiling/freezing; ch07 text is as intended; the shape cue shows for each edge.
- [ ] `corepack pnpm gate` exits 0. (Main session runs science-fact-checker, dialogue-tone-editor and three-disposal-reviewer.)
