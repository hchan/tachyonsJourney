---
id: T-0976
title: Lazy-load the ending scenes to win back entry-bundle headroom
kind: perf
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/registry.ts, src/game/scenes/registry.test.ts, src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, src/main.ts, src/game/scenes/keys.test.ts]
---
## Goal
The entry chunk is ~32.6 kB gzip against a 32.5 kB budget (`corepack pnpm -s build && node tools/ci/size-check.ts`). T-0967 found the panels are already lazy; the real weight is scenes in `PHASE1_SCENES` (registry.ts). `EndingChoiceScene` and `EndingScene` are only needed in the last chapters: move them out of `PHASE1_SCENES` into `LAZY_SCENE_LOADERS` (lazyScenes.ts) so each becomes its own chunk.

Their start data is not mini-game data, so the `PlaceholderMiniGame` fallback cannot stand in. Read how `fallbackKey` and `SKIP_ON_FAILURE` work, then make a failed ending-chunk load leave the player unstuck (no game over), and say in the commit which path you chose. Also prefetch both chunks quietly with `ensure()` once the game is running (for example after the title scene shows), so a later offline moment rarely matters; a failed prefetch must be silent.

Leave `BigBangScene` and `ResultScene` always loaded (needed early). Do not edit `Director.ts` (shared file); if you find you must, stop and report.
## Acceptance
- [ ] Entry chunk gzip drops by at least 1 kB from the baseline you measure first; report both numbers. Do not change the budget.
- [ ] A test proves `EndingChoice` and `Ending` are no longer in `PHASE1_SCENES` and have loaders; a test covers the failure path for an ending key (fails first).
- [ ] Teardown rules hold (CLAUDE.md); no new listeners left after shutdown.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Main session runs code-reviewer and three-disposal-reviewer. No dependency changes.
