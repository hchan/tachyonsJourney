---
id: T-2079
title: Show the star kitchen win sparkle in small windows with the largest text
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2072]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts, src/game/minigames/winSparkle.ts, src/game/minigames/winSparkle.test.ts]
---

## Goal

At 640x360 and 480x270 with the largest text, the kitchen's board and winning line fill the width, so the win sparkle has no
free canvas beside them. It stays mid-world, under the board, and the player does not see it. T-2072 left these two sizes as
they were. A fix may need the shared sparkle to take a smaller spread (`src/game/minigames/winSparkle.ts`). If so, make that
an option, so the other games keep the sparkle they have.

## Acceptance

- [ ] A test that fails without the change.
- [ ] Pictures of a kitchen win at 640x360 and 480x270 with the largest text, with the sparkle visible and clear of the words
      and Keep going.

## Notes / DO NOT

- Do not change wording, rules, hit areas, focus order or layout.
