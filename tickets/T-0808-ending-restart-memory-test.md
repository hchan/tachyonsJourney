---
id: T-0808
title: EndingScene restart memory baseline and stale-mount tests
kind: test
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0807]
files: [src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
three-disposal-reviewer on T-0806: the restart tests use a fake host and only assert dispose calls. Add (a) a test against a real ThreeHost over src/three/testing/memoryRenderer.ts that mounts the ending backdrop, restarts (create, create), shuts down, and checks info.memory geometries and textures return to baseline; (b) a stale-run test where the first getThreeHost promise resolves only after the second create, asserting mountForScene is never called for the stale run.
## Acceptance
- [ ] (a) fails if teardown's unmount call is removed locally (restore after); (b) fails if the runId re-check in mountBackdrop is removed locally (restore after).
- [ ] Uses vi.waitFor, no fixed sleeps. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Test only; do not edit EndingScene.ts or EndingScene.test.ts.
