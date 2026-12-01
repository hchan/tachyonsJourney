---
id: T-0160
title: GPU config loader, errors and redaction
kind: ci
status: draft
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/gpu/config.ts, tools/gpu/errors.ts, tools/gpu/redact.ts, tools/ci/gpu-config.test.ts, .gitignore]
---
## Goal
loadGpuConfig(env, opts): env TJ_GPU_HOST/_USER/_KEY/_PORT/_MODE/_DISTRO wins, then TJ_GPU_CONFIG, then the owner-chosen gitignored file tools/gpu/local.json in the main checkout (found via git rev-parse --git-common-dir so worktrees work). Missing value throws GpuError NOT_SET_UP (exit 97) naming only the key. redact()/safeMessage() replace host, user, key path, any IPv4 and user@host; raw ssh stderr is never printed. Tests live in tools/ci/ (node --test only collects there). OWNER DECIDED 2026-11-30: config lives in the repo, gitignored (tools/gpu/local.json); direct WSL is allowed when the PC is reachable, otherwise jobs stay queued (see T-0163). local.json is refused if tracked, not ignored, or looser than mode 600; add the .gitignore line and a git check-ignore test. T-0115's scan reads tracked files only, so it never sees this file.

## Acceptance
- [ ] Env beats file; missing value exits 97 without printing values; a file with mode looser than 600 is refused.
- [ ] Fake host/user/key built at runtime never appear in any message.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Opus plan 2026-11-30 (narrowing)
`local.json` holds only an ssh alias, the WSL distro and the mode; the real host, user and key stay in `~/.ssh/config`. Write fresh; model the redact helper on the sibling repo's `redact.ts` (tamingTheElements), port with a header "ported from tamingTheElements@<sha>". Keep check-ignore and mode-600 tests. Do not import from the sibling repo.
