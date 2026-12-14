---
id: T-0359
title: "Re-land T-0352 and T-0358: GPU ssh retry and long-lived session"
kind: code
status: done
chapter: none
parent: T-0352
size: S
model: sonnet
depends: []
files: [tools/gpu/tunnel.ts, tools/gpu/transport-ssh.ts, tools/ci/gpu-tunnel.test.ts, tools/ci/gpu-transport.test.ts, tickets/done/T-0359-reland-gpu-ssh-session.md]
---
## Goal
T-0352 was reverted because pc-secrets read a property name in tools/gpu/tunnel.ts as a LAN hostname. T-0358 renamed that option to `forwards` but was reverted too, because its own ticket text quoted the old name. Bring the files over from T-0358's commit unchanged.

## Acceptance
- [ ] `node tools/ci/pc-secrets.ts` is clean with every file staged.
- [ ] `corepack pnpm gate` passes.
