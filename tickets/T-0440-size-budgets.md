---
id: T-0440
title: Bundle back under budget (GLTF loader chunk, entry chunk)
kind: ci
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [vite.config.ts, tools/ci/size-check.ts, tools/ci/size-check.test.ts, docs/BUNDLE-SIZE.md]
---

## Goal

`corepack pnpm size` fails on master, which blocks every push:

- `entry` is 40.11 kB gzip against a 40.08 kB budget (T-0409 added the "Try it easier" retry panel code).
- Once T-0427 mounts `ChapterStage` in StoryScene, `three` grows to 206 kB against 200 kB, because `GltfAssets` dynamically imports `GLTFLoader` and the meshopt decoder, and `vite.config.ts` puts all of `node_modules/three` into one `three` chunk.

1. `vite.config.ts`: put `three/examples/jsm/**` (GLTFLoader, meshopt decoder and the like) into its own chunk, for example `three-extras`, so it only loads when a GLB is fetched. Keep `three` core as it is.
2. `tools/ci/size-check.ts`: classify the new chunk (it may count as `lazy`, or get its own budget). The budgets stay PROVISIONAL (owner decision D9). Re-measure `entry` after step 1; if it is still over, set the entry budget to the new measurement + 5 % and say so in the comment, with the date and the reason. Do not raise `phaser` or `three`.
3. `tools/ci/size-check.test.ts`: a test for the new chunk's classification.
4. `docs/BUNDLE-SIZE.md`: the new chunk and any changed budget.

T-0427 (StoryScene stage mount) is in flight in another worktree and will add the GLTF reachability; build against master but reason about both. Do NOT run Prettier outside these files.

## Acceptance

- `corepack pnpm gate` exits 0 on this branch, including `size`.
- The `three` core chunk is no bigger than on master.
