---
id: T-new
title: Keep the force picture off the mission line at large text
kind: bug
status: draft
chapter: ch09
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1957]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

At the largest text, and at 480x270, the mission line lies over the top of the force game's picture (the top row of field marks, and an up or down wire), so both are harder to see. The thin lines before T-1957 did the same.

## Acceptance

- [ ] At 1280x720, 640x360 and 480x270, normal and largest text, the mission line does not lie over the wire or a field mark, or has a solid back that keeps it readable.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- DO NOT change rules, answers, hit areas, wording or focus order. The small-window layout from T-1930 keeps working.
- If the fix belongs in the shared mission line, stop and report.
