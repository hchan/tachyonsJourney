---
id: T-0802
title: EndingScene live reduced-motion test waits for the stage instead of a fixed 20 ms sleep
kind: bug
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.test.ts]
---
## Goal
The `EndingScene live reduced motion` test (T-0787) sleeps a fixed 20 ms (around line 279) and then expects `host.mounted[0]`. mountBackdrop waits on getThreeHost (the mock does `await import('three')`) and on loadEndingBackdropKit(). Under full-gate load that takes longer than 20 ms, so the test fails now and then (seen in T-0798's gate). Poll instead (the T-0784 pattern), and stop a failing test from leaking stubs and host state.
## Acceptance
- [ ] Fails first: with an extra 30 ms delay added inside the ThreeHost mock's getThreeHost, the test fails today and passes after the change. Remove the delay before committing.
- [ ] Uses `await vi.waitFor(() => expect(host.mounted).toHaveLength(1), { timeout: 2000 })`; no `setTimeout(r, 20)` left in the file.
- [ ] An afterEach runs `vi.unstubAllGlobals()` and resets host.on, host.mounted and bus handlers.
- [ ] `corepack pnpm exec vitest run src/game/scenes/EndingScene.test.ts` passes 20 runs in a row; `corepack pnpm gate` exits 0.
## Notes / DO NOT
Leave the 0 ms flush tests in other describe blocks. Do not edit EndingScene.ts (T-0803 owns it).
