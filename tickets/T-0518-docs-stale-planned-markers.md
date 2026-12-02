---
id: T-0518
title: Clear stale (planned) markers that name done tickets
kind: docs
status: ready
chapter: none
size: S
model: sonnet
priority: normal
parent: T-0488
depends: [T-0498]
files: [docs/ACCESSIBILITY.md, docs/art/ASSET-LIST.md, docs/art/ASSET-PIPELINE.md, docs/art/GPU-TRANSPORT.md, docs/ASSET-LICENSES.md, docs/AUDIENCE.md, docs/legacy/MIGRATION.md, docs/OPTIMISTIC-CI.md, docs/RELEASE-CHECKLIST.md, docs/story/CHAPTERS.md, docs/story/MINIGAME-PLAN.md, docs/UI-SCALE.md]
---

## Goal

`node tools/ci/docs-planned.ts` (T-0498) reports about 30 lines that say `(planned)` next to a ticket id that is already done. For each finding in the files above:

- If the work exists, describe it in present tense and drop `(planned)`. Check the code first; docs describe only what exists.
- If the line mixes a done id with a genuinely planned item, split it so the planned part keeps `(planned)` and no longer sits next to the done id.

`docs/story/ENDINGS.md` is left out (T-0447 owns it). Never write the GPU PC's host, IP, user or key; run `node tools/ci/pc-secrets.ts`. Do NOT run Prettier outside these files.

## Acceptance

- `node tools/ci/docs-planned.ts` reports no findings in the listed files.
- `corepack pnpm gate` exits 0.
