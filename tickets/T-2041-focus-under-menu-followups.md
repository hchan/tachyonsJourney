---
id: T-2041
title: Check the games that load behind the Menu in small windows
kind: bug
status: ready
parent: T-1933
priority: low
size: M
model: sonnet
depends: [T-2036, T-2040]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, docs/ACCESSIBILITY.md]
---

## Goal

T-2036 lets a mini-game that loads behind the Menu take the focus only when the Menu closes. Its reviews left these points,
found by reading and not reproduced:

- Platformer: the focus now comes after the text column was scrolled to its top, so it could scroll the words away.
- Fossils: the layout sees the Menu focused and skips `reveal()`, so the first card could stay partly cut off.
- A settings change under the Menu could replace the control that is waiting for the focus; the focus then stays on the Menu button.
- Holding Enter on Resume could press the control that has just been focused.

## Acceptance

- [ ] Try each point in headless Chrome at 480x270 and 640x360 with the largest text. Fix only what really happens.
- [ ] A test with the real `PauseMenu` covers closing by Escape, by Resume and after Settings, and exit to title.
- [ ] docs/ACCESSIBILITY.md says what happens when a game loads behind a dialog.
- [ ] A test fails without each fix.

## Notes / DO NOT

- Do not change what happens when no dialog is open. The fossil file is shared with T-2039 and T-2040: do those first.
