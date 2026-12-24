---
id: T-1822
title: The string game's mission line and skip button can be read at the largest text size
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1810]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Two problems seen in the T-1810 screenshots of `ch12.game`, Text size largest, 1280x720 and 1024x768. Both are older than T-1810.

1. **Mission line over the 3D characters.** The white mission line runs across Tachyon's yellow ball on the left and the pink ball on the right. White on yellow hides the first letters of "Mission". Give the line in this game the same dark backing as the text block (`TEXT_BACKING`), only as wide as its words, so the characters still show around it. At normal text size the line is already clear of the characters, so it must look the same as now there.
2. **Tiny skip label.** "S Skip the tugs" never sets a font, so it stays at the browser's small default whatever the Text size setting. Make it follow the setting. The extra height must not push the text block over the string or the beads.

## Acceptance
- [ ] Screenshots at largest text, 1280x720 and 1024x768, before the first tug and at the first bead: every letter of the mission line can be read, and the skip label is as large as the text around it.
- [ ] Screenshot at normal text, 1280x720: the mission line looks the same as before.
- [ ] Tests that fail without the change, one for each problem.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT edit `MiniGameScene.ts`: the other games share its mission line.
- `placeString()` already finds the mission line and measures it. The backing must not upset that measurement.
- The skip button stays at least 44px high and wide.
