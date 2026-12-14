---
id: T-0376
title: "Test the shell's visibilitychange wiring and its removal on destroy"
kind: test
status: done
chapter: none
size: XS
model: sonnet
depends: [T-0375]
files: [src/game/shell.test.ts, tickets/done/T-0376-shell-visibility-test.md]
---
## Goal
T-0373 made `shell.ts` call `SynthHost.setHidden` on `visibilitychange`, but only SynthHost is tested. Add shell tests: hidden and visible reach the synth from `game.registry`, a missing synth is harmless, and destroy removes the listener. Test only; change `shell.ts` only if a test shows a real bug (then report it as a deviation).

## Acceptance
- [ ] The new tests pass and fail if the listener wiring is removed.
- [ ] `corepack pnpm gate` passes.
