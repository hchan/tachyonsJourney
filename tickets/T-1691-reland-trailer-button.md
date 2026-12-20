---
id: T-1691
title: Re-land the "Watch the trailer" Title button (T-1687) with a re-measured entry budget
kind: task
status: ready
chapter: none
parent: T-0058
priority: normal
size: S
model: sonnet
depends: [T-1686]
files: [src/game/Director.ts, src/game/Director.trailer.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.trailer.test.ts, docs/ARCHITECTURE.md, tools/ci/size-check.ts, docs/BUNDLE-SIZE.md]
---
## Goal
T-1687 (commit 59139d8b) passed its tests, typecheck and lint, and both reviews approved it. Landing reverted it (20e6d153) because the gate's size check failed: the entry chunk measured 34.43 kB gzip against a budget of 34.29 kB. `merge.ts` refuses a reverted id, so this ticket re-lands the same work the T-0320 way. It branches fresh from master and runs `git checkout 59139d8b -- <the five T-1687 files>`. It never reverts the revert.

The extra 0.14 kB is real Title and Director code, which the Title needs at startup. Re-baseline the entry budget the way T-0440, T-0531 and T-1405 did: the new measurement plus 5%.
- tools/ci/size-check.ts: `entry: Math.round(34.43 * KB * 1.05)` (36.15 kB), and a dated history comment naming T-1691 and T-1687.
- docs/BUNDLE-SIZE.md: update the entry row to 36.15 kB, keeping the history (T-1691, 34.43 kB measured x 1.05; was 34.29 kB from T-1405).
- In docs/ARCHITECTURE.md, the TrailerScene row names the Title button and `Director.playTrailer` (as in 59139d8b).

## Acceptance
- [ ] The five T-1687 files match 59139d8b byte for byte.
- [ ] Fails-first: `node tools/ci/size-check.ts` on a fresh `corepack pnpm build` fails before the budget change and passes after it.
- [ ] Run `corepack pnpm gate`. It must be green; this ticket needs the build, so a headless build is allowed.
