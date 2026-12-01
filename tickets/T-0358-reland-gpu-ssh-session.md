---
id: T-0358
title: "Re-land T-0352: GPU ssh retry and long-lived session, option renamed to forwards"
kind: code
status: ready
chapter: none
parent: T-0352
size: S
model: sonnet
depends: []
files: [tools/gpu/tunnel.ts, tools/gpu/transport-ssh.ts, tools/ci/gpu-tunnel.test.ts, tools/ci/gpu-transport.test.ts, tickets/T-0358-reland-gpu-ssh-session.md]
---
## Goal
T-0352 (merge 0522d60) was reverted: pc-secrets read `opts.local` in tools/gpu/tunnel.ts as a `.local` hostname. Bring its files over from 0522d60^2 and rename the `SessionOpts.local` option to `forwards`.

## Acceptance
- [ ] `node tools/ci/pc-secrets.ts` is clean.
- [ ] `corepack pnpm gate` passes.
