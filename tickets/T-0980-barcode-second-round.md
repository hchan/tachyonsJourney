---
id: T-0980
title: Star barcode gets a second round with three elements (normal difficulty)
kind: feature
chapter: ch04
parent: none
status: ready
priority: high
size: M
model: sonnet
depends: []
files: [src/core/spectralLines.ts, src/core/spectralLines.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
The barcode game has a single round (normal: 2 elements). On normal difficulty add round 2 with 3 different elements, following the redshift (T-0936) and ratio (T-0937) pattern. Gentle difficulty stays one round (main-session decision 2026-12-02). Retry keeps round 1 won.
## Acceptance
- [ ] Core (fails first): `makeRound(seed, difficulty, round)` gives 3 different elements in round 2 on normal.
- [ ] Scene: on normal, winning round 1 starts round 2 and only round 2 calls `win()`; gentle wins after one round; held Enter counts once (T-0953); the winSparkle (T-0961) fires only on the final win.
- [ ] Round line is DOM text, placed clear of the mission line and Hint button (MISSION_CLEAR, see RedshiftGame), draft for owner: "Round 1 of 2" / "Round 2 of 2: a busier star."
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Don't change the line wavelengths. Read `node_modules/phaser/skills/scenes/SKILL.md` first. Main session runs dialogue-tone-editor and three-disposal-reviewer.
