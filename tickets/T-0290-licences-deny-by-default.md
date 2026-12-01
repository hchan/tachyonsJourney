---
id: T-0290
title: Credits mark every non-cleared licence row and parse escaped pipes
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/licences.ts, src/core/licences.test.ts, tools/ci/asset-licences.ts, tools/ci/asset-licences.test.ts]
---
## Goal
code-reviewer (2026-11-30): `isUncleared` misses `ai-generated-unreviewed`, so unreviewed AI art would show without "Not cleared". Deny by default: only `cleared` counts as cleared. Also the core parser splits on escaped `\|`; move the unescaped-pipe splitter into src/core and import it from the tool (tools may import src/core).

## Acceptance
- [ ] Tests: `ai-generated-unreviewed` is uncleared; a row with `\|` round-trips with the right status.
- [ ] `corepack pnpm gate` exits 0.
