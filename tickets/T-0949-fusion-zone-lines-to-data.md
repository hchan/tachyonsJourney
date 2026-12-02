---
id: T-0949
title: Move Fusion and Zone Band player text into story data (wording unchanged)
kind: content
chapter: none
parent: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [src/story/miniGameLines.ts, src/story/miniGameLines.test.ts, src/game/minigames/fusion/FusionGame.ts, src/game/minigames/fusion/FusionGame.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Player-facing text is hard-coded in scene code: FusionGame.ts (~169, 200-201, 237, 239, 247) and ZoneBandGame.ts (~32 `ROUND_TWO_TEXT`, 128-129, 139, 193, 227, 259). Create `src/story/miniGameLines.ts` (typed, pure data, like `stringMemories.ts`) and import from it in both scenes. Move sentences and button labels the player reads. Every string stays byte-identical. The standalone `?scene=` fallback specs (FusionGame.ts ~29-39) are developer fixtures and stay.
## Acceptance
- [ ] Test (fail first): the two scene files contain none of the moved literals; miniGameLines.test.ts checks each line is non-empty and <= 25 words.
- [ ] Existing scene tests pass; `corepack pnpm gate` exits 0.
## Notes
Do not edit src/story/types.ts or chapters/index.ts. Main session runs science-fact-checker and three-disposal-reviewer.
