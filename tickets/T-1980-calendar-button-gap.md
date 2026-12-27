---
id: T-1980
title: Leave a gap between the cosmic calendar's event buttons
kind: bug
status: ready
chapter: all
priority: low
size: S
model: sonnet
depends: [T-1974]
files: [src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

In the zoomed views of the cosmic calendar ("31 December" and "the last minute"), an event button whose label wraps onto two lines touches the button below it. At 1280x720 and normal text size this shows between "Galaxies are rushing apart" and "Scientists spot the speed-up".

## Acceptance

- [ ] Neighbouring event buttons have a visible gap at every zoom level, and a test fails without the change.
- [ ] Buttons stay at least 44px tall.

## Notes / DO NOT

- DO NOT change event text or order.
