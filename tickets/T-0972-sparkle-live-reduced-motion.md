---
id: T-0972
title: Win sparkle settles at once when reduced motion turns on
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/winSparkle.ts, src/game/minigames/winSparkle.test.ts, docs/REDUCED-MOTION.md]
---
## Goal
A sparkle already running ignores a live reduced-motion change. Add 'registry' to `SparkleScene` and listen for `changedata-reducedMotion` (use the shared registry key constant). When the value turns true, destroy the sparks at once. Remove the listener inside `destroy()`. Guard with `scene.registry?.events` so test fakes without a registry still work. Add a WinSparkle row to the REDUCED-MOTION.md table.
## Acceptance
- [ ] Tests (fail first): setting the registry key to true mid-sparkle removes all sparks; after `destroy()` the registry has no listener left; a false value changes nothing.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer and docs-reviewer.
## Notes / DO NOT
Keep the `winSparkle()` signature the same; in-flight tickets call it.
