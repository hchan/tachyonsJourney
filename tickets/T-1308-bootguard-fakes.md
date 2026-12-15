---
id: T-1308
title: Tighten bootGuard test fakes and cover browserCanRender
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1307]
files: [src/game/bootGuard.test.ts]
---
## Goal
The fake removeEventListener deletes by type and ignores the function. Make it check the handler. Add tests: no second alert when an error event follows a failed boot; destroy twice is safe; browserCanRender for webgl2, webgl, 2d, none and a throwing createElement. Acceptance: the stricter fake fails if destroy passes a different function.
