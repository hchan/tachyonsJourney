---
id: T-0807
title: EndingScene calls host.unmount unconditionally; the test fake host gets unmount
kind: task
status: ready
chapter: ch12
parent: none
priority: low
size: XS
model: sonnet
depends: [T-0806]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
T-0806 typed EndingScene's stored host with an optional `unmount` and calls `unmount?.()`, only because the fake host in EndingScene.test.ts lacks `unmount`. The real ThreeHost always has it. Add an `unmount` (spy or no-op) to that fake, make the field's type require `unmount` (ideally `Pick<ThreeHost, 'mountForScene' | 'unmount'>` or similar), and call it without `?.`.
## Acceptance
- [ ] `grep -n "unmount?\." src/game/scenes/EndingScene.ts` prints nothing (prints a line today).
- [ ] EndingScene.test.ts, EndingScene.restart.test.ts and EndingScene.memory.test.ts pass; `corepack pnpm gate` exits 0.
## Notes / DO NOT
No behaviour change. Do not edit ThreeHost.ts.
