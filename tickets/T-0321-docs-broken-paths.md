---
id: T-0321
title: Fix broken backticked paths found by the docs honesty test
kind: docs
status: draft
chapter: none
parent: T-0039
size: S
model: sonnet
depends: [T-0039]
files: [docs/BRANCHING.md, docs/OPTIMISTIC-CI.md, docs/RELEASE-CHECKLIST.md, docs/art/ASSET-LIST.md, docs/art/GPU-ART.md, docs/story/MINIGAME-PLAN.md, tools/ci/docs-links.test.ts]
---
## Goal
`tools/ci/docs-links.test.ts` has a `knownBroken` list of backticked paths that do not exist. Fix each doc (mark the line `(planned)` or point at the real path) and empty the list.

- `.claude/hooks/guard-git.mjs` in BRANCHING.md and OPTIMISTIC-CI.md (the file is gone).
- `public/assets/3d/`, `public/assets/sprites/`, `art/provenance/3d/props/acorn.glb.json` in ASSET-LIST.md and GPU-ART.md (nothing generated yet).
- `tests/e2e/playwright.config.ts` in RELEASE-CHECKLIST.md line 85 (a later ticket creates it; mark the line planned).
- `src/game/minigames/catalogue.ts` in MINIGAME-PLAN.md.

## Acceptance
- [ ] `knownBroken` in the test is an empty array and `corepack pnpm test` passes.
