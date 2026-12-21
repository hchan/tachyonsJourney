---
id: T-1722
title: Preload always starts Title (drop the dead startScene read)
kind: task
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
T-1717 removed the only writer of the `startScene` registry key (the `?scene=` shortcut in `boot.ts`). `PreloadScene.ts` (~line 127) still reads it before falling back to `SceneKey.Title`. Replace the lookup with `this.scene.start(SceneKey.Title)`.

## Acceptance
- [ ] Fails first: a `PreloadScene.test.ts` case sets `registry.startScene` to another key and asserts Preload still starts `SceneKey.Title`. It fails before the change.
- [ ] `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Do not touch `src/game/boot.test.ts` (T-1719 is editing it); its assertion that the key stays unset is fine to keep.
