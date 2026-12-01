---
id: T-0352
title: "GPU transport: retry kex resets and a long-lived ssh session with port forwards"
kind: code
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: []
files: [tools/gpu/tunnel.ts, tools/gpu/transport-ssh.ts, tools/ci/gpu-tunnel.test.ts, tools/ci/gpu-transport.test.ts, tickets/T-0352-gpu-ssh-session.md]
---
## Goal
Context: `qa <suite> --remote` will run the QA browser inside WSL on the owner's RTX 4060 PC (see T-0355). Probed 2026-12-01: WSL distro Ubuntu has /usr/bin/google-chrome, /dev/dxg, libd3d12.so and Mesa 25.2 (d3d12 gallium driver), python 3.12. The PC's sshd sometimes resets new connections during kex ("kex_exchange_identification: read: Connection reset by peer", ssh exit 255). Never put a host, IP, user, key or token in the repo; use `<gpu-host-alias>`. Everything is tested on the Mac with fakes or MockTransport; nothing in a test connects anywhere. Tool tests must live directly in tools/ci/ or tools/qa/ (the only node --test globs).

1. **Retry:** in `SshTransport` (exec, put, get), when ssh exits 255 and stderr matches `/kex_exchange_identification|Connection reset by peer|Connection closed by remote host/`, retry up to 3 times with 1 s, 2 s, 4 s waits (an injectable `sleep` for tests; a timer, not a shell loop). Auth failures and other errors are not retried. Export `SSH_OPTS`.
2. **Session:** new `tools/gpu/tunnel.ts`:
   - `sessionArgs(cfg, { local?: [localPort, remotePort][], argv?: string[] })`: `SSH_OPTS` + `-o ExitOnForwardFailure=yes` + `-L 127.0.0.1:L:127.0.0.1:R` per pair + alias, then `-N` when there is no argv, else `buildWslCommand(argv, cfg)`.
   - `openSession(spawnFn, args, { marker?, timeoutMs })` returns `{ ready: Promise<void>, lines: string[], close(): void }`. `ready` resolves on the marker line on stdout (or after spawn with no marker), and rejects on exit (255 gives UNREACHABLE via `classifyExit`) or timeout (TIMEOUT). `close()` ends stdin and kills only its own child. Messages go through `redact`.

## Acceptance
- [ ] Tests (fail first) with a fake spawn/EventEmitter: two resets then success makes 3 calls; an auth error is not retried; argv order for `-L` and `-N`; marker resolves `ready`; early exit 255 rejects UNREACHABLE; timeout rejects TIMEOUT; `close` signals only the fake child.
- [ ] Existing gpu-transport tests still pass. `corepack pnpm gate` passes.
