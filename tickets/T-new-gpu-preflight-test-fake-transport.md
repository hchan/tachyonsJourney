---
id: T-new
title: "gpu-preflight cli test must inject a fake transport (it spawns real ssh)"
kind: code
status: draft
chapter: none
parent: T-0352
size: S
model: sonnet
depends: []
files: [tools/ci/gpu-preflight.test.ts]
---
## Goal
The test "maps a config problem to 97 and prints no value" in tools/ci/gpu-preflight.test.ts calls `runCli(['preflight'], ...)` without `makeTransport`, so it builds a real `SshTransport` and spawns ssh. It fails on master in the T-0352 worktree (returned code not in 97-99). Pass a `makeTransport` returning a `MockTransport`, and assert the config error path without any process spawn.

## Acceptance
- [ ] The test spawns nothing and passes; `corepack pnpm gate` passes.
