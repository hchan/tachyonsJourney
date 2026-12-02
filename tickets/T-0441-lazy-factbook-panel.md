---
id: T-0441
title: Load the Fact book panel lazily (TitleScene still imports it statically)
kind: cleanup
status: dropped
chapter: none
size: S
model: sonnet
depends: [T-0434]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

Vite reports INEFFECTIVE_DYNAMIC_IMPORT: `src/game/shell.ts` imports `ui/FactBookPanel` with `import()`, but `TitleScene.ts` imports it statically, so the panel stays in the entry chunk. Load it with `import()` in TitleScene's `onFactBook` too (panels dep stays injectable for tests), then check `size` drops.

## Acceptance

- The warning is gone, entry chunk shrinks, gate exits 0.

Dropped: superseded by T-0540.
