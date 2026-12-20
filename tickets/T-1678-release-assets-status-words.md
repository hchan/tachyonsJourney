---
id: T-1678
title: Deploy asset check accepts owner-made and rejects blocked, as ASSET-LICENSES says
kind: ci
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/release-assets.ts, tools/ci/release-assets.test.ts, docs/OPTIMISTIC-CI.md]
---
## Goal
docs/ASSET-LICENSES.md says that `owner-made` assets can ship and `blocked` assets can never ship. The `ALLOWED` list in tools/ci/release-assets.ts has neither word, so a LICENSES.md row marked `owner-made` fails the deploy as "bad status". Add `owner-made` as passing and `blocked` as an explicit failure with a clear message. Change the tool, not T-0095; this is a process call made under the owner's delegation, 2026-12-19. Update the matching line in docs/OPTIMISTIC-CI.md if it lists the allowed words.

## Acceptance
- Fails first: a new test case expecting exit 0 for `{ 'img/a.png': 'owner-made' }` fails today. A case for `blocked` expects a non-zero exit and a message naming the file.
- `corepack pnpm test`, typecheck and lint pass. code-reviewer afterwards.
