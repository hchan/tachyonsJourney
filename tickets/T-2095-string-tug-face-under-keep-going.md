---
id: T-2095
title: Keep going covers part of Tachyon's face after the string game in the smallest windows
kind: bug
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2093]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---
## Goal
After the chapter 12 string game is won, the Keep going button does not cover either friend's face.

Seen in headless Chrome while building T-2093 (CSS px, boxes as left, top, right, bottom):

- 480x270, largest Text size: Keep going [16, 16, 123, 82] covers the right part of the left face [111, 11, 133, 33]. This is the same with and without T-2093.
- 320x180, normal Text size: Keep going [8, 8, 83, 52] still covers about 9 px of the left face (x 74 to 88). Before T-2093 it covered the whole face.

## Acceptance
- [ ] a test that fails without the change: at 480x270 largest Text size the left face's box does not meet the Keep going box
- [ ] after the win, a headless picture at 480x270 (largest) and 320x180 (normal) shows both faces clear of Keep going, Hint, Menu and the story words
- [ ] tests from the T-2093 review: a live resize 599 to 600 px and back at normal text, and the tug test also with `reachedCount: 3`
- [ ] at 600 to 640 px wide, normal text, the tugged string is measured in a browser against the mission line; if it crosses the words, it is fixed

## Notes / DO NOT
- Do not hide the pair, and do not move or resize Keep going (it belongs to the shared mini-game scene).
- The 600 to 640 px crossing is a reviewer's arithmetic from reading the code, not something seen. It would be older than T-2093.
