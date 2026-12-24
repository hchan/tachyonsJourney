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
depends: [T-1832, T-1846, T-1852, T-1853, T-1857]
files: [index.html, src/game/ui/indexCss.test.ts, docs/UI-SCALE.md]
---
## Goal
Seen in screenshots while building T-1826. In a 640x360 window (200% zoom) with Text size largest,
the Menu and Hint buttons sit over the right end of the barcode game's star strip (about 675 to
700 nm), and the mission line is as wide as it is on a large screen. T-1826 shrinks the mission
line from inside the barcode game only, by restyling the shared line.

In small windows, move Hint to the top-left corner, level with Menu. The mission line already keeps equal space free on both sides, so the corner is empty, and this also takes Hint off the words in several games (T-1848).

- Use one rule in `index.html` for `[data-hint-button]` and `[data-keep-going]`, with `!important` to beat the inline styles, for `(max-width: 1023px), (max-height: 575px)`. No scene code.
- The mission line's size stays as it is. The sound caption over the barcode game's mission line is T-1864.

## Acceptance
- [ ] Screenshots at 640x360, 900x506 and 960x540, normal and largest text: Hint and Menu share a top edge, and neither covers the barcode strip. "Keep going" uses the same corner.
- [ ] `ch05.game`, `ch07.game` and `ch12.game` keep the width of their string and words at those sizes.
- [ ] Hint has not moved at 1024x768 and 1280x720.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change layouts in windows at least 1024px wide and 576px tall.
- Tab order stays as it is.
