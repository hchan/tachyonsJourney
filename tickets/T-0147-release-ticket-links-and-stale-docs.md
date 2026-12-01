---
id: T-0147
title: Fix release ticket links and out-of-date release docs
kind: docs
status: ready
chapter: none
parent: T-0090
size: S
model: haiku
depends: [T-0146]
files: [tickets/T-0059*.md, tickets/T-0099*.md, tickets/T-0090*.md, docs/RELEASE-CHECKLIST.md, docs/ASSET-LICENSES.md]
---
## Goal
- T-0059: `parent: T-0090`, `depends: [T-0095]`, Goal limited to the Credits screen (T-0092 owns removing unlicensed files).
- T-0099: add T-0060 to `depends`.
- RELEASE-CHECKLIST: remove "pages.yml has no licence check yet" (T-0091 is done).
- ASSET-LICENSES.md ~line 46: drop "Neither exists yet"; describe release-assets.ts as it is.

## Acceptance
- [ ] Docs only describe what exists; planned items marked `(planned)`.
- [ ] docs-reviewer clean; `corepack pnpm gate` green.
