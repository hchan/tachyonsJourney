---
id: T-1852
title: The word on the Hint button grows with the window as Menu does
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1846]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
Seen in headless screenshots of `ch03.game` and `ch08.game` while building T-1824. The Hint button
grows with the window, but its word does not: it stays small, in a serif font, beside a much larger
"Menu" (clearest at 3840x2160, normal text). The shared button helper in
`src/game/minigames/attemptPanel.ts` sets `font:inherit`, and `mountHintButton()` in
`MiniGameScene.ts` adds no size that follows `--ui-scale`. Only the two platform games were looked at.

## Acceptance
- [ ] "Hint" and "Keep going" use the same font size and family as Menu at 640, 1280 and 3840 wide, normal and
  largest text, checked by computed style and screenshot.
- [ ] No words or controls newly under the button at 640x360 and 1280x720 (see T-1848).
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- Set the font on these two buttons only. The shared helper in `attemptPanel.ts` also styles the panel buttons, so leave it alone.
