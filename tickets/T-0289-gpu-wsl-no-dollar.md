---
id: T-0289
title: WSL exec line works under PowerShell (no $ in the remote command)
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/gpu/wsl.ts, tools/gpu/gpu-wsl.test.ts]
---
## Goal
code-reviewer (2026-11-30, T-0237): `bash -c "$(echo <b64> | base64 -d)"` is expanded by PowerShell on the Windows side, where base64 does not exist, so every GPU exec fails. Use a form with no `$`, for example `bash -c "bash <(echo <b64> | base64 -d)"`, keeping stdin free. Restore the "no `$`" assertion in the test. Use fake hosts only.

## Acceptance
- [ ] Test asserts the remote line has no `$` and decodes to the script.
- [ ] `corepack pnpm gate` exits 0.
