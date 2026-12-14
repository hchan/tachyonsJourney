---
id: T-0357
title: "Tests: gpu-preflight CLI test ignores a real tools/gpu/local.json and never connects"
kind: test
status: done
chapter: none
parent: none
size: XS
model: sonnet
depends: []
files: [tools/ci/gpu-preflight.test.ts, tickets/done/T-0357-gpu-preflight-test-hermetic.md]
---
## Goal
"maps a config problem to 97" set a blank distro and expected a config error. Once the owner's gitignored tools/gpu/local.json existed in the main checkout, the loader filled the blank distro from it, built a real SshTransport and returned 94, failing every gate on that machine. Point TJ_GPU_CONFIG at an empty temp file and inject a transport that throws.

## Acceptance
- [ ] The test passes with and without a real tools/gpu/local.json present, and never spawns ssh.
- [ ] `corepack pnpm gate` passes.
