---
id: T-1797
title: The lazy Credits test does not time out on a busy laptop
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.test.ts]
---
## Goal
"after the lazy import, closing Credits puts focus back on the Credits button" (`TitleScene.test.ts`, near line 1339) does a real lazy import, then waits with `vi.waitFor` at its default limit of 1 second. It failed once at a load of about 26 while T-1783 was being built, and passed alone. A slow import is not a bug, and a red here can bounce a good landing.

- Load the lazy module before the timed wait (for example, `await import(...)` of the same module at the start of the test), or give this one `waitFor` a longer limit, whichever keeps the test honest. The test must still go through the scene's own lazy import.
- Check the other two `waitFor` calls in the file (near lines 1083 and 1173). Change them only if they wait on a real import too.

## Acceptance
- The test still fails if closing Credits does not return focus (show this by breaking it by hand, then undo).
- No product code changes.
- Gate green.
