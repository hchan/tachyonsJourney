---
id: T-0618
title: gate:remote CLI on the remote-gate core
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0617, T-0611]
files: [tools/ci/gate-remote.ts, tools/ci/gate-remote.test.ts, package.json]
---
## Goal
`node tools/ci/gate-remote.ts [--pc|--local|--auto] [--setup-node] [--dry-run]`. `--auto` is the default: it uses the PC when the laptop's 1-minute load is above 20, and falls back to local `corepack pnpm gate` when the PC is unreachable (94), busy (75 or 77) or in quiet hours (76), printing one line that says why. It exits with the gate's own exit code. `package.json` gets one line: `"gate:remote": "node tools/ci/gate-remote.ts"`.

## Acceptance
- [ ] With an injected load, transport mock and local runner, the tests cover each fallback, that `--pc` doesn't fall back, that `--dry-run` opens no transport and reads no config, and that the output is redacted.
- [ ] `corepack pnpm gate` exits 0.

## Notes / DO NOT
- `package.json` is a shared file: add only this script and no dependencies.
