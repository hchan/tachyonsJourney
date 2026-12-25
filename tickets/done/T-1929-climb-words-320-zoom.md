---
id: T-1929
title: The chapter 3 words show at 400x225 with huge or largest text
kind: bug
status: dropped
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1926]
---

## Goal

Seen while building T-1926, in headless Chrome, the same before and after that change: in `ch03.game` at 400x225 (1280x720 at 320% zoom) with Text size huge or largest, no whole line of the box with the how-to and the live line shows during play. The box is 11px tall at huge and 0px at largest. The mission line is already right across there, so moving it gives no more room.

## Acceptance

- [ ] At 400x225, Text size huge and largest, at least one whole line of the box shows, and the arrow buttons stay in the window.
- [ ] At 1280x720 with normal text nothing changes.
- [ ] A test that fails without the change. Before and after screenshots.

## Notes / DO NOT

- DO NOT change any wording.

## Dropped

2026-12-24, main session. At 400x225 (about 320% zoom) there is no room left for the words once the mission line and the arrow buttons are in the window.
