---
id: T-1171
title: Check the mini-game id up front instead of a bare catch
kind: bug
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1168]
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
From the review of T-1166. play() wraps miniGameInit in a bare catch, which would also hide a future bug in building a spec. Instead check miniGameSpecs(chapter).some(s => s.id === step.miniGameId) before calling and skip when absent; let other errors surface. Keep T-1166's test green and add one showing a non-unknown-id throw is not swallowed. Director.ts is shared: no other agent on it.
