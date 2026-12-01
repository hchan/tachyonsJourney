---
id: T-0161
title: One-line WSL command builder, Transport, SSH and mock
kind: ci
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0160]
files: [tools/gpu/wsl.ts, tools/gpu/transport.ts, tools/gpu/transport-ssh.ts, tools/gpu/transport-mock.ts, tools/ci/gpu-wsl.test.ts, tools/ci/gpu-transport.test.ts]
---
## Goal
buildWslCommand(argv,cfg) returns ONE line (script base64-encoded so cmd/PowerShell/bash quoting and reversed multi-line pastes cannot break it; throws over 7000 chars). decodeWslOutput handles UTF-16LE with/without BOM, falls back to UTF-8. Transport {exec, put, get}; SshTransport argv has BatchMode and IdentitiesOnly (built, never spawned in tests); exit 255 is UNREACHABLE or AUTH. MockTransport records calls, keeps a fake file store, simulates timeout, UTF-16 output and 255. Tests never connect anywhere.

## Acceptance
- [ ] Quotes, $, backticks and ; round-trip; no newline in output; UTF-16 variants decode equal.
- [ ] 255, auth failure and timeout classify correctly.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Opus plan 2026-11-30 (rewrite to port)
Port the small pure helpers from the sibling `tools/ci/pc-remote.ts` (`sshArgs`, ping, exit 255/94 "unreachable" handling, UTF-16 WSL output decoding, fake-ssh test idea), each with a "ported from tamingTheElements@<sha>" header. Copy, do not import or vendor (relative ../ci imports, ~20 modules). Confirm the owner is happy to reuse the sibling code (no LICENSE file there).
