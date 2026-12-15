---
id: T-1183
title: Tighten the skipped-result stub self-check
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.test.ts]
---
## Goal
From T-1182. The stub self-check uses a plain toThrow(), so it would pass if the stub threw for an unrelated reason. Assert the exact message (the skip-only wording violation), and prove it: removing the You skipped line from the stub must make the self-check fail.
