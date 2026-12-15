---
id: T-1080
title: REMOTE-GATE.md: describe the code that now exists; add doc-guard test
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/ci/REMOTE-GATE.md, tools/ci/remote-gate-doc.test.ts]
---
## Goal
The doc says design only and nothing exists, but tools/ci/gate-remote.ts and tools/gpu/remote-gate.ts exist. Fix: .tj-lock-hash (not .lock-hash), pnpm-store (not .pnpm-store/), Transport.put sync is implemented not (planned). Keep the design rationale and add a 'current' section on top. Do not claim any PC run that is not confirmed in the repo. Only $HOME placeholders, never any host, IP, user or alias (run node tools/ci/pc-secrets.ts). Add tools/ci/remote-gate-doc.test.ts checking the doc against exported constants GATE_LOCK, GPU_LANE_LOCK, EXIT_QUIET_HOURS, NODE_VERSION, LOAD_THRESHOLD and the gate-remote flags, with a mutated-copy self-test.
