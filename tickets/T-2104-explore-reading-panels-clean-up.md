---
id: T-2104
title: Recap quiz, calendar, discoveries and Word book panels clean up after a throwing open
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: [T-2102]
files: [src/game/ui/RecapQuizPanel.ts, src/game/ui/RecapQuizPanel.test.ts, src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CosmicCalendarPanel.test.ts, src/game/ui/DiscoveriesPanel.ts, src/game/ui/DiscoveriesPanel.test.ts, src/game/ui/WordBookPanel.ts, src/game/ui/WordBookPanel.test.ts]
---

## Goal

`openRecapQuizPanel`, `openCosmicCalendarPanel`, `openDiscoveriesPanel` and `openWordBookPanel` add a `keydown`
listener to the document, append their overlay and then focus, with no `try`. Explore opens all four and catches a
throw: it brings the hub back, but it has no handle, so the sub panel's listeners stay, and after a focus throw so does
its overlay. Do what T-2102 did for the three Title panels: remove the overlay and listeners, then rethrow, without
calling `onClose`. Read from the code; not reproduced in a test.

## Acceptance

- [ ] Failing-first test for each panel: a throw late in the open leaves no overlay and no document listener.
- [ ] The error still reaches the caller, and `onClose` is not called.
