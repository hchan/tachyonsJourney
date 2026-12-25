---
id: T-1924
title: The chapter 3 miss panel never slides up over the Menu button
kind: bug
status: ready
chapter: ch03
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1922]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---

## Goal

Seen in headless screenshots while building T-1922, the same before and after that change. In `ch03.game` at 480x270 with Text size largest, after "Try again" was clicked with the mouse and the next miss, the miss panel sat too high: its top was at y 19, over most of the Menu button and the mission line, with the arrow buttons showing below it. The first miss panel reached the bottom of the window.

Find the cause before choosing a fix. One guess, not checked: a box with `overflow: hidden` got scrolled by a focus or a click and never went back. If so, it may happen at other window sizes and in other games.

Also, from T-1925: the lifted button row stops 4px above the Privacy link, and a focus ring reaches 5px past its button, so the ring of "Skip for now" runs 1px under the link at 640x360 with Text size largest.

## Acceptance

- [ ] The report names the cause, and says which other games and window sizes (at least `ch08.game`, one game that is not a climb, and 640x360) were tried and whether they show it.
- [ ] At 480x270 and 640x360, Text size largest, the first, second and third miss panels in `ch03.game` all reach the bottom of the window and do not cover Menu, with retries by mouse and by keyboard. Before and after screenshots.
- [ ] The lifted button row leaves at least 6px between a button and the Privacy link.
- [ ] At 1280x720 with normal text nothing changes.
- [ ] Tests that fail without the changes. Gate green.

## Notes / DO NOT

- If the right fix is in a file not listed here, stop and report the cause instead of working round it.
- DO NOT change any wording.
