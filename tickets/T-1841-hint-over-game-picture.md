---
id: T-1841
title: Menu and Hint leave the game picture clear in small windows
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1832]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts]
---
## Goal
Seen in screenshots while building T-1826. In a 640x360 window (200% zoom) with Text size largest,
the Menu and Hint buttons sit over the right end of the barcode game's star strip (about 675 to
700 nm), and the mission line is as wide as it is on a large screen. T-1826 shrinks the mission
line from inside the barcode game only, by restyling the shared line.

- Keep Menu and Hint small enough, or place them, so that they cover no part of a game's picture in
  a small window. Buttons stay at least 44px.
- Decide whether the small-window size of the mission line belongs in `MiniGameScene`, so every game
  gets it, and if so remove the barcode game's own copy (add its two files to `files:` first).
- At 640x360 with the largest text, the sound caption covers part of the barcode game's mission line, because
  T-1826 starts that line higher there. Keep the two apart.

## Acceptance
- [ ] Screenshots at 640x360, normal and largest text: the whole barcode star strip can be seen,
  and the sound caption does not cover the mission line.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change layouts in windows 1024px wide and up.
