---
id: T-1836
title: Garry's mission line stays off the flag ledge
kind: bug
status: ready
chapter: ch03
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1823, T-1825]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
In `ch03.game` at 1280x720 the mission line runs across the flag ledge at the top of the climb, at normal text as well as largest. White words on the mint ledge are hard to read, and the ledge is the goal. T-1823 moved this game's other words off the ledges but left the mission line, which is shared. Move the line, in this game only, into the free right side above the other words.

## Acceptance
- [ ] Screenshots of `ch03.game` at normal and largest text, 1280x720 and 1024x768: the mission line crosses no ledge or flag, and is clear of Menu, Hint, the sound caption and the text box.
- [ ] `ch08.game` looks the same as before.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT edit `MiniGameScene.ts`: the other games share the mission line. DO NOT move the ledges or change wording.
