---
id: T-0167
title: One licence parser, status list and AI-row rules in CI
kind: ci
status: draft
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0166]
files: [tools/ci/release-assets.ts, tools/ci/release-assets.test.ts, src/game/licenses.test.ts]
---
## Goal
release-assets.ts and licenses.test.ts both use asset-licences.parseLicences. Allowed statuses: unknown, owner-made-unconfirmed, ai-generated-unreviewed, reviewed, cleared. Every 3d/ row needs a prompt id and a provenance file. Only this ticket edits those two files.

## Acceptance
- [ ] Bad status fails; missing provenance fails.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
