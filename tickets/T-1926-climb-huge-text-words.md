---
id: T-1926
title: The chapter 3 words stay readable at 480x270 with huge text
kind: bug
status: ready
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1924]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---

## Goal

Seen while building T-1924, in headless Chrome, the same before and after that change: in `ch03.game` at 480x270 with Text size huge, the box with the how-to and the live line is 2px tall, so none of those words show during play. The mission line stays in the side column there and the arrow buttons just fit under it.

With Text size largest, T-1924 puts the mission line right across, which leaves about 56px for the words.

## Acceptance

- [ ] At 480x270, Text size huge, at least one whole line of the box shows, and the arrow buttons stay in the window.
- [ ] At 1280x720 with normal text nothing changes.
- [ ] `ch08.game` at the same size is no worse.
- [ ] Gate green.
- [ ] A test that fails without the change. Before and after screenshots.

## Notes / DO NOT

- DO NOT change any wording.
