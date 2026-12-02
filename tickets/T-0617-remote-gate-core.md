---
id: T-0617
title: Remote-gate core - guarded lock, Node 22 check and user-local setup, run and parse
kind: ci
status: ready
chapter: none
priority: normal
size: M
model: sonnet
depends: []
files: [tools/gpu/remote-gate.ts, tools/gpu/pc-lock.ts, tools/ci/gpu-lock.test.ts, tools/ci/gpu-remote-gate.test.ts]
---
## Goal
- `pc-lock.ts`: add `LockOptions.lockPath` (default `GPU_LANE_LOCK`, must match `^\$HOME/\.[a-z0-9.-]+\.lock$`) and `memFloorKb` (default `MEM_FLOOR_KB`, unchanged). Existing behaviour stays byte-identical when these are left out.
- `remote-gate.ts`, pure apart from an injected `Transport`:
  - `GATE_LOCK` = `$HOME/.tj-cpu-gate.lock` (a separate lock, not the GPU lane, per T-0611's design). `GATE_MEM_FLOOR_KB = 4194304` (4 GiB, the other project's request). PC load must be ≤ 0.75 × cores. No GPU guards (the gate does not use the GPU). Quiet hours 23:00–07:00 still apply via `lockedScript`.
  - Node: `nodeCheckScript()` and `parseNodeMajor()` prefer `$HOME/tj-gate/node/bin`, then PATH. The PC has 18.19 and needs ≥ 22.
  - **Explicit setup step:** `nodeInstallScript(NODE_VERSION)`, with `NODE_VERSION` a pinned constant: the newest v22.x on nodejs.org/dist when you build (state it in your report). Download the linux-x64 tarball and `SHASUMS256.txt` from nodejs.org, run `sha256sum -c --ignore-missing`, extract to `$HOME/tj-gate/node-v<ver>` and symlink `$HOME/tj-gate/node`. No sudo and no shell-rc edits. Only `{ setupNode: true }` runs it.
  - `gateScript(key)`: `$HOME/tj-gate/<key>`, a shared `--store-dir`, skip install when the lockfile hash is unchanged, `nice`, then `echo TJ_GATE_EXIT $?`.
  - `parseGateExit()`. `runRemoteGate(t, opts)` sends the tar from an injected packer through `t.put`, streams output through `redact()`, and maps 94, 75, 76 and 77.

## Acceptance
- [ ] `node --test tools/ci/gpu-lock.test.ts tools/ci/gpu-remote-gate.test.ts` passes, using only `transport-mock.ts` and fakes: lockPath and memFloor options, Node <22 is refused unless setupNode, the sha256 check comes before extraction, the sync excludes `.env*`, `tools/gpu/local.json` and `.claude/settings.local.json`, and fake host values never reach the output.
- [ ] The tests fail with `remote-gate.ts` removed. `corepack pnpm gate` exits 0.

## Notes / DO NOT
- Never ssh by hand and never touch the real PC. Don't touch `docs/ci/REMOTE-GATE.md` (T-0611 is writing it).
