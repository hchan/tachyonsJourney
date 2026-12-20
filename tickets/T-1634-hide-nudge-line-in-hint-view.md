---
id: T-1634
title: Hide the try-it-easier nudge in the hint-only view
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
After two or more misses the hint-only view still shows the line "Press 'Try it easier'", although that button is hidden while the child is only looking at a hint. In `attemptPanel.ts` (~line 157) add `&& !asked` to `showNudge`. No other string changes.

## Acceptance
- Fails first: `update(2, false, true)` shows no nudge line; `update(2, false)` still does.
- Gate green. code-reviewer runs before landing.
