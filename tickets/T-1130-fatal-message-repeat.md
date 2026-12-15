---
id: T-1130
title: FatalMessage: ignore held Enter and fire reload at most once
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts]
---
## Goal
The auto-focused button calls opts.reload() on every click with no guard. Ignore repeat Enter/Space keydown on it and make reload fire at most once. Acceptance: two clicks call reload once; a repeat Enter calls it zero times. Fails first.
