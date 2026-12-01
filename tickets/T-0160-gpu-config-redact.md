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
loadGpuConfig(env, opts): env TJ_GPU_HOST/_USER/_KEY/_PORT/_MODE/_DISTRO wins, then TJ_GPU_CONFIG, then ~/.config/tachyons-journey/gpu.json. Missing value throws GpuError NOT_SET_UP (exit 97) naming only the key. redact()/safeMessage() replace host, user, key path, any IPv4 and user@host; raw ssh stderr is never printed. Tests live in tools/ci/ (node --test only collects there). OWNER DECISIONS: (1) config outside the repo (recommended) or gitignored tools/gpu/local.json; (2) GPU-ART s6 says job server only, so direct SSH needs approval as a fallback.

## Acceptance
- [ ] Env beats file; missing value exits 97 without printing values; a file with mode looser than 600 is refused.
- [ ] Fake host/user/key built at runtime never appear in any message.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
