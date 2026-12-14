---
id: T-0367
title: "qa fallback: rerun locally only on a real PC drop; short lock wait in auto mode"
kind: code
status: done
chapter: none
parent: T-0355
size: S
model: sonnet
depends: [T-0355]
files: [tools/qa/remote.ts, tools/qa/remote.test.ts, tools/qa/run.ts, tools/qa/run.test.ts, tickets/done/T-0367-qa-drop-detection.md]
---
## Goal
1. The drop check (remote.ts ~122) matches `CDP`, `closed` and `socket` in any error. So a real game hang reruns on the laptop under SwiftShader, which hides GPU-only failures. Fix: count a drop only if the remote handle reports that its sessions have exited. Add an injectable `isDropped()` (or similar) on the handle that remote.ts checks; don't edit remote-chrome.ts or tunnel.ts (other tickets own them), so make it optional and default to false. Never rerun when `--update` is set, because baselines must not come from the laptop renderer.
2. In auto mode, pass a short lock wait (`lockWaitS: 60`) to the remote launch, so a busy PC falls back within about 2 minutes instead of about 31. `--remote` keeps the default of 600.

## Acceptance
- [ ] Tests (fail first):
  - a CDP timeout without a dropped session is not rerun;
  - a dropped session is rerun once;
  - with `--update` there is no rerun;
  - auto mode passes lockWaitS 60, and `--remote` does not.
- [ ] `node tools/ci/pc-secrets.ts` is clean, and `corepack pnpm gate` passes.
