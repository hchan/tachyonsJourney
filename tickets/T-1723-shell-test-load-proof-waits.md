---
id: T-1723
title: Shell tests wait for lazy panels without a 1 s timeout
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: XS
model: sonnet
depends: []
files: [src/game/shell.test.ts]
---
## Goal
`src/game/shell.test.ts` waits for lazily imported panels with `vi.waitFor` and its default 1000 ms timeout (`settingsUp` ~line 228, the Fact book test ~459, ~523). Under machine load the dynamic import can take longer: "the Fact book opens from the pause menu" failed once in a T-1721 builder run and passed on rerun. This is the same flake class that got T-1714 reverted on landing.
Make these waits load-proof: either await the lazy import itself (as T-1715 did with a promise resolved by the code under test), or give `vi.waitFor` an explicit generous timeout (e.g. `{ timeout: 15000 }`) and the test a matching explicit timeout.

## Acceptance
- [ ] Fails first: show the old wait fails when the import is slowed (e.g. a local, uncommitted delay or a mocked slow import over 1 s), and the new wait passes under the same delay.
- [ ] No `vi.waitFor` in the file relies on the default timeout.
- [ ] `corepack pnpm exec vitest run src/game/shell.test.ts` passes 10 times in a row; `corepack pnpm test`, typecheck, lint, depcruise pass.

## Notes / DO NOT
- Test file only. If `shell.ts` must change, STOP and report.
