---
id: T-0141
title: Load mini-game scenes lazily so the entry chunk shrinks
kind: feature
status: review
chapter: all
parent: T-0094
size: M
model: sonnet
depends: []
files: [src/game/scenes/registry.ts, src/game/scenes/adapters.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, src/main.ts]
---
## Goal
`registry.ts` imports all mini-games statically, so they sit in the 1.48 MB main chunk (build warning). Make each mini-game a dynamic `import()` chunk. A lazy scene runner (in `lazyScenes.ts`, wrapped by `adapters.ts`, used from `main.ts`) awaits the import, calls `game.scene.add` once, then starts the scene. `Director.ts` must NOT change: the SceneRunner it receives stays the same shape (start/stop/pause/resume). Skip, retry and the no-game-over contract must behave exactly as before. Read `node_modules/phaser/skills/scenes/SKILL.md` and `docs/ARCHITECTURE.md`.

## Acceptance
- [ ] `lazyScenes.test.ts` with fakes: a scene is added once and then started; a second start does not add again; start before the import resolves still ends up started once; a failed import reports an error and does not leave the Director stuck (the Director can offer retry or skip).
- [ ] After `corepack pnpm build`, no mini-game module is in the entry chunk's static imports (state the before/after chunk sizes in the report).
- [ ] `walkthrough.test.ts` and Director tests pass unchanged. `corepack pnpm gate` exit 0.

## Notes / DO NOT
- No dependency or vite.config.ts change (T-0094 owns vite config).
- `three-disposal-reviewer` after the change.
