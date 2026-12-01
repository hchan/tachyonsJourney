---
id: T-0211
title: GPU config and redaction review fixes
kind: code
status: ready
chapter: none
parent: T-0160
size: S
model: sonnet
depends: [T-0160]
files: [tools/gpu/config.ts, tools/gpu/redact.ts, tools/ci/gpu-config.test.ts]
---
## Goal
Fix the code review of T-0160.
1. redact.ts: also redact single-label `user@host`; bare hostnames given in `known` case-insensitively; IPv6; tokens (`Bearer ...`, `ghp_...`, `key=...`, long hex); Windows key paths (`C:\Users\x\.ssh\...`), `/Users/` and `/root/` paths; apply `known` before the home-path rewrite.
2. config.ts: the "inside repo" test must compare `realpathSync` values with `path.relative` (fails open today for symlinks and `/repo-other` siblings); resolve a relative `TJ_GPU_CONFIG` against `opts.cwd`; a missing `TJ_GPU_CONFIG` file gives a clear BAD_CONFIG naming the variable (not the path); handle git missing (null stdout) as a GpuError; wrap stat errors so paths do not reach messages. Document that `TJ_GPU_CONFIG` replaces the default file.
3. Tests: TJ_GPU_CONFIG (inside, outside, relative, missing), bad mode (exit 99), array/null JSON, whitespace env fallback, the new redaction cases, and `-c commit.gpgsign=false` on the test's git commits.

## Acceptance
- [ ] `corepack pnpm gate` green.
