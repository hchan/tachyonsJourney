---
id: T-0744
title: THREE-BRIDGE.md lists every backdrop and ending backdrop; drop stale ChapterStage (planned)
kind: docs
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md, src/three/stages/threeBridgeDoc.test.ts]
---
## Goal
Document every id in `BACKDROP_IDS` (including `lensing` for ch09 and `redshift-field`, no chapter yet) and `endingBackdrops.ts` (used by EndingScene once T-0714 lands; say "(planned)" for that use). Remove the line calling `ChapterStage` (planned).
## Acceptance
- [ ] Test (fails first): every `BACKDROP_IDS` entry appears in the doc; no line says ChapterStage is (planned).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No code changes.
