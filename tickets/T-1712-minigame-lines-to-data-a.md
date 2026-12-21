---
id: T-1712
title: Mini-game sentences move into data (spin pair, kitchen, fossils, ratio)
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/TESTING.md, src/story/miniGameLines.ts, src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/inlineText.contract.test.ts]
---
## Goal
CLAUDE.md says story text lives in data, not scene code. Some mini-games still write player-facing sentences inline as `say('...')` or `textContent = '...'` (for example `FossilLayersGame.ts:103,123`, `StarKitchenGame.ts:93,116,119`). `src/story/miniGameLines.ts` already holds `ZONE_LINES` and `FUSION_LINES`.
- Move every inline player-facing sentence in the four games above into a per-game constant in `src/story/miniGameLines.ts` (for example `KITCHEN_LINES`), **word for word**. No wording changes.
- Add `src/game/minigames/inlineText.contract.test.ts`. It reads every `src/game/minigames/**/*Game.ts` and fails on a `say(` or `textContent =` whose argument is a string literal starting with a capital letter. It carries a `PENDING` list naming the T-1713 files (Platformer, Force, TimingRing, StarBarcode, String, Redshift); T-1713 empties it.

## Acceptance
- [ ] Fails first: the contract test fails on the four games before the move.
- [ ] After: it passes, with only the T-1713 files in `PENDING`. A test asserts `PENDING` names only files that really exist.
- [ ] Check `kindWords.contract.test.ts` (and any test that reads these strings) still passes; if one pins text by location, STOP and report.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Do not touch `src/story/types.ts`. No wording changes. Labels of single words (button captions) may stay inline if they are not sentences.
