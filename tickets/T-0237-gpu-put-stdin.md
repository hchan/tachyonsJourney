---
id: T-0237
title: GPU transport: put() and exec stdin actually deliver data; no EPIPE crash
kind: bug
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0161]
files: [tools/gpu/wsl.ts, tools/gpu/transport-ssh.ts, tools/ci/gpu-wsl.test.ts, tools/ci/gpu-transport.test.ts]
---

## Goal
Review of 4fcc5b1: the remote line runs `echo <b64> | base64 -d | bash`, so the inner bash reads its script from the pipe and `cat > "$1"` gets nothing: put() writes a 0-byte file and reports success; same for exec with opts.stdin. Run the script with `bash -c "$(echo <b64> | base64 -d)"` (keep it one line, keep the 7000-char limit). Also add `p.stdin?.on('error', ...)` in transport-ssh.ts:69 so an early ssh exit gives a TransportError, not an EPIPE crash.

## Acceptance
- [ ] A real local-bash round-trip test (no ssh) pipes PAYLOAD through the built command and gets PAYLOAD back; it fails on today's code.
- [ ] A test where the fake child closes stdin early yields a TransportError, not an uncaught error.
- [ ] Gate green.
