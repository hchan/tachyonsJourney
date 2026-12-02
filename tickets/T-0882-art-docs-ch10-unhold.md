---
id: T-0882
title: Art docs still say ch10 and Ingrid are on hold until T-0040
kind: docs
status: draft
chapter: ch10
parent: T-0040
priority: low
size: S
model: sonnet
depends: [T-0820]
files: [docs/art/ASSET-LIST.md, docs/art/STYLE-BIBLE.md, docs/art/GPU-ART.md]
---
## Goal
T-0040 is closed (ch10 is a draft, Ingrid speaks in it). Update ASSET-LIST.md:24,55, STYLE-BIBLE.md:27 and GPU-ART.md:40, which still say "on hold until T-0040 / do not make". Keep owner approval of the draft as the gate for making art.
## Acceptance
- [ ] No doc says ch10 is a placeholder or points at T-0040 as open. `corepack pnpm gate` exits 0.
