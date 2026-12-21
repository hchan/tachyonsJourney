---
id: T-1713
title: Mini-game sentences move into data (platformer, force, timing, barcode, string, redshift)
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1712]
files: [src/game/minigames/kindWords.contract.test.ts, src/story/miniGameLines.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/force/ForceGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/inlineText.contract.test.ts]
---
## Goal
Second half of T-1712. Move every inline player-facing sentence (`say('...')`, `textContent = '...'`) in the six games above into per-game constants in `src/story/miniGameLines.ts`, **word for word** (for example `PlatformerGame.ts:155`, `ForceGame.ts:165`, `StarBarcodeGame.ts:205`). Then empty the `PENDING` list in `inlineText.contract.test.ts`.

## Acceptance
- [ ] Fails first: removing a file from `PENDING` makes the contract test fail before its move.
- [ ] After: `PENDING` is empty and the test passes.
- [ ] Any test that reads these strings still passes; if one pins text by location, STOP and report.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Do not touch `src/story/types.ts`. No wording changes. Check the folder names above exist first; if a game lives elsewhere, use its real path and report.
