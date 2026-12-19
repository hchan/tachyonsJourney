---
id: T-1611
title: Remove stale "(planned)" markers for things that exist
kind: docs
chapter: none
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: []
files: [docs/SCIENCE-NOTES.md, docs/legacy/LEGACY-SPEC.md, docs/THREE-BRIDGE.md, docs/AUDIENCE.md]
---
## Goal
Docs describe only what exists. Fix stale markers:
- docs/SCIENCE-NOTES.md:3 says story chapters are planned; they are built (src/story/chapters).
- docs/SCIENCE-NOTES.md:62 calls the Big Rip ending a README TODO; `big-rip` is in src/story/endings.ts.
- docs/legacy/LEGACY-SPEC.md:121,126 call T-0024 and T-0012 planned; both are in tickets/done/.
- docs/THREE-BRIDGE.md:138 marks PERFORMANCE.md planned; it exists, so link it.
- docs/AUDIENCE.md:10 says "current / planned" for `spoken`; T-0062 is done.
Verify each claim before editing. Do not touch legacy/, README.md or docs/README.md.
## Acceptance
- `corepack pnpm docs:planned` (if present) and the gate stay green. docs-reviewer runs before landing.
