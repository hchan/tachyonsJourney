---
id: T-1802
title: The ratio message has no room at 200 percent zoom with the largest text
kind: bug
status: ready
chapter: ch09-smartest-man
parent: none
priority: low
size: S
model: sonnet
depends: [T-1793]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
At 640x360 (200 percent browser zoom) with the largest text size, the counts and buttons fill all the room below the mission line. The block that holds the message is 0px high, so the message is not in view. It is still announced. Before T-1793 the message was printed under the buttons there.

## Acceptance
- [ ] A test that fails without the change.
- [ ] At 640x360 with the largest text, at least two full lines of the message can be read, and no text is over other text or buttons.
- [ ] `corepack pnpm check:post-merge` is green.
