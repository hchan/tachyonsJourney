---
id: T-0366
title: "GPU tunnel: a forward is ready only when its local port answers"
kind: code
status: done
chapter: none
parent: T-0362
size: S
model: sonnet
depends: [T-0362]
files: [tools/gpu/tunnel.ts, tools/ci/gpu-tunnel.test.ts, tickets/done/T-0366-tunnel-forward-ready-probe.md]
---
## Goal
Today a forwards-only session counts as ready 500 ms after spawn (tunnel.ts ~123-127), and `connectToPage` does not retry. On an ssh handshake slower than 500 ms, the connect gets ECONNREFUSED, so auto mode needlessly falls back and `--remote` fails.

Fix: add an option `probePort?: number`. When set, readiness polls `127.0.0.1:<probePort>` with a TCP connect (every 200 ms, within timeoutMs). It is ready on the first success, and rejects if the child exits first or time runs out. Make the probe injectable for tests. Keep the settle window as the fallback when no probePort is given.

## Acceptance
- [ ] Tests (fail first) with a fake child and a fake probe:
  - ready waits for the probe;
  - an exit before the probe succeeds rejects;
  - a timeout rejects;
  - with no probePort, the old behaviour is kept.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
