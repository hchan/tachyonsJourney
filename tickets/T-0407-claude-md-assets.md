---
id: T-0407
title: CLAUDE.md Assets section matches the dropped music and font
kind: docs
status: ready
chapter: none
size: XS
model: sonnet
depends: []
files: [CLAUDE.md]
---

## Goal

`CLAUDE.md` "Assets" still says "The music track and the Stoney Billy font have UNKNOWN licences: not cleared for a public build." T-0092 removed them from `public/assets/` (see `docs/ASSET-LICENSES.md` line 5). Replace that sentence with one saying they were removed from `public/assets/` by T-0092, remain only in `legacy/` and git history, and must not come back without a cleared licence. Change nothing else in CLAUDE.md.

## Acceptance

- `git diff` touches only that sentence.
- `corepack pnpm gate` exits 0.
