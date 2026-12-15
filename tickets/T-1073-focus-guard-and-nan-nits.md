---
id: T-1073
title: Test the focus-outside guard in Explore and Friends panels; tidy T-1070 nits
kind: task
chapter: none
parent: T-1065
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/ui/FriendsPanel.ts, src/game/ui/FriendsPanel.test.ts, src/core/timingRing.ts, src/core/dodge.ts, src/core/nanAudit.test.ts]
---
## Goal
Follow-ups from the T-1070 and T-1072 reviews. Behaviour must not change except where stated.
1. ExplorePanel and FriendsPanel: add a test that sets focus outside the panel (for example the opener), presses Tab then Shift+Tab, and expects focus on index 1 (the first button) both times. Replace `order.indexOf(active as Focusable)` with `active === null || !order.includes(active) ? 1 : nextFocusIndex(...)`. Rename the Explore wrap test to "Shift+Tab from content wraps to the close button".
2. timingRing.ts `isOnTime`: return false at once when `tMs` is not finite, so a hit never depends on FAR_PHASE. Add a test.
3. dodge.ts moveToward (~line 133): a non-finite step (including -Infinity) means no move (`Number.isFinite(rawStep) ? rawStep : 0`). Add a test.
4. nanAudit.test.ts: drop the redundant ALL, NAN_ONLY, INF_ONLY aliases and pass BAD directly.
