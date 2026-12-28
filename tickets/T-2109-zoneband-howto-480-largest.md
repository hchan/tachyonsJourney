---
id: T-2109
title: Zone game hides its intro and how-to at 480x270 with largest text
kind: bug
status: draft
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-2092]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

At 480x270 with largest text (ch05.game, ch07.game) the box holding the intro and how-to gets a `max-height` of about
2 CSS px, so neither can be read. It had 0 before T-2092, so they were hidden then too. Now that the box is 2px tall
rather than 0, the textmax suite also lists the two texts as "cannot be scrolled into view".

## Acceptance

- [ ] A failing-first test: at this size the how-to is either readable (a line or more, scrollable) or the box takes no room and cannot be focused.
- [ ] The status lines, the picture and the two steer buttons stay in view; other tested sizes do not change.

## Notes / DO NOT

- The height comes from `layoutFitted`: `barTop() - top - rest`.
