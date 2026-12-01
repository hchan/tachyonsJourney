---
id: T-0472
title: Fix the three/three-extras chunk split and re-land the StoryScene 3D stage (T-0427)
kind: code
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [vite.config.ts, tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/BUNDLE-SIZE.md, src/game/scenes/storyStage.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---

## Goal

T-0427 (merge 3e0fe87) was reverted by landing: with `GltfAssets` reachable, the T-0440 rule in `vite.config.ts` (`three-extras` group listed before `three`) put ALL of three, core included, into one `three-extras` chunk (815 kB raw, 206 kB gzip), there was no `three` chunk, and size-check counted it as `lazy` (150 kB budget).

1. Bring T-0427's files over from its good commit, with no merge of the old branch: `git checkout 0dcbffa -- src/game/scenes/storyStage.ts src/game/scenes/StoryScene.ts src/game/scenes/StoryScene.test.ts` (T-0174's ticket edit already landed? check; do not edit other tickets).
2. Fix the chunking so `three` core stays its own chunk (about 186 kB gzip) and only `three/examples/jsm` code (GLTFLoader, meshopt decoder) lands in `three-extras`. Rollup's advanced chunk groups may pull shared dependencies into the first group; check the Vite 8 / Rolldown `advancedChunks` options (priority, or a `test` that excludes core) and verify with a real build.
3. `size-check.ts`: give `three-extras` its own budget (measured + 10 %, PROVISIONAL, D9), and make `classify` never call a chunk holding three core `lazy`. Test it.
4. `docs/BUNDLE-SIZE.md`: the real chunk sizes after the fix.

Do NOT raise the `three` budget. Do NOT run Prettier outside these files.

## Acceptance

- `corepack pnpm gate` exits 0 including `size`, with StoryScene mounting ChapterStage.
- The build shows a `three` chunk no bigger than on master and a separate small `three-extras` chunk.
- Changelog: StoryScene shows the chapter's 3D stage (re-land of T-0427).
