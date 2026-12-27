---
id: T-1992
title: Tell the running mini-game when high contrast changes
kind: bug
status: ready
chapter: all
parent: T-1970
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---

## Goal

Add one watcher to `MiniGameScene` that calls an overridable, empty `onHighContrastChange(on: boolean)`, following the existing `onReducedMotionChange` pattern. The games override it in T-1993 to T-2000.

## Acceptance

- [ ] Turning `data-high-contrast` on and off calls the hook once each time; rewriting the same value calls nothing (`applySettings.ts` rewrites it on every settings change).
- [ ] No observer is left after shutdown or after the scene is started again.
- [ ] Works where a test has no `documentElement` or `MutationObserver`.
- [ ] Tests that fail without the change; gate green.

## Notes / DO NOT

- Start it in `create()` after `build()`, with `attributeFilter: ['data-high-contrast']` on `documentElement`; disconnect through `cleanups`.
- DO NOT add a base field named `highContrast`: games have a private field of that name.
- DO NOT restart the scene: `build()` resets the child's progress.
- In the hook's comment, say that the menu pauses the scene, so no `update()` runs and an override must repaint at once.
