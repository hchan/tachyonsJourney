---
id: T-2081
title: The string stays visible at 480x270 with largest text
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2076]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

At 480x270 with the largest text size, the mission line wraps to four lines and ends at about 192 CSS px, while the text
box starts at about 166. The box covers the end of the mission line and the whole string, friends and Tachyon. The box
measures the same before and after T-2076.

## Acceptance

- [ ] A failing-first test: at this size the string and Tachyon are visible, and the mission line can be read.
- [ ] Layouts at the other tested sizes do not change.

## Notes / DO NOT

- If the mission line's own layout has to change, that is outside these files: stop and report.
