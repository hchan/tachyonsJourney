---
id: T-2092
title: The mission line wraps to four lines at 480x270 with largest text
kind: bug
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2081, T-2089]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---

## Goal

At 480x270 with the largest text, the mission line has 128px of padding on each side, which leaves 224px for its
words, so it wraps to four lines and ends at about 192 CSS px. That leaves little room below it. In the string game
(T-2081) the text box then sits beside the Skip button and is one line high. During the two tugs it is about 256px
wide: it shows "Tug the string" and the rest has to be scrolled to.

## Acceptance

- [ ] A failing-first test: at this size the mission line takes fewer lines and stays clear of the Hint and Menu
      buttons.
- [ ] Layouts at the other tested sizes do not change.
- [ ] The string game is checked at this size: its block has more room for words.
- [ ] The colour pick game (ch04.game) still shows all six buttons at 480x270 with the largest text. Its `fitButtons()`
      uses the sideways row only when not even one upright button fits under the mission line; it must use it when the
      whole upright group does not fit. A failing-first test covers this.

## Notes / DO NOT

- `MiniGameScene.ts` is shared by every mini-game: run all of `src/game` and look at the other games too.
