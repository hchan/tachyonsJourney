---
id: T-0914
title: ch10 Ingrid guides the redshift game
kind: content
status: ready
chapter: ch10
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch10-the-runaway-galaxies.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
README (~:169) says "help Ingrid", and the owner said yes to Ingrid in ch10. `RedshiftGame.ts` never names her and its text (~:27) is marked placeholder. Put Ingrid's guide lines in the ch10 chapter data (howToPlay/hint or the mini-game's spec text: light stretched by expanding space shifts redder, and far enough becomes infrared — Ingrid's kind of light), and have the game's live line read them from data. All new text "draft for owner", ≤ 25 words per line, facts ≤ 35 with science tags, hints say "try again". Separate from scratch idea T-0822 (an infrared round).
## Acceptance
- [ ] Tests (fail first): ch10 data names Ingrid in the mini-game text; RedshiftGame shows that text and has no placeholder marker left.
- [ ] `corepack pnpm gate` exits 0. (Main session runs science-fact-checker and dialogue-tone-editor.)
## Notes / DO NOT
Do not edit src/story/types.ts or chapters/index.ts.
