---
id: T-1143
title: Pin the real Big Bang flash rate (max 3 per second)
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.flashRate.test.ts]
---
## Goal
Test-only. photosensitivity.test.ts checks static tween legs only. Drive the Big Bang scene's clock through its whole beat list (reuse the existing BigBangScene test harness if one exists) and assert at most 3 flash starts in any 1000 ms window with reduced motion off, and flash overlay alpha stays 0 with reduced motion on. Acceptance: shortening one beat gap in a temp edit turns it red (show once, then revert).
