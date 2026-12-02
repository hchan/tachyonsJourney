---
id: T-0199
title: Bake-off prompt set (10 prompts, fixed seeds)
kind: art
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [art/bakeoff/prompts.json, tools/ci/bakeoff-prompts.test.ts]
---
## Goal
Ten prompts that follow `docs/art/STYLE-BIBLE.md` (approved 2026-12-01): Tachyon, three more cast members, a planet, a nebula, a star, a prop, a UI icon and one free choice. Each has an `id`, `prompt`, `negative` (from the style bible), an integer `seed` and `model: "sdxl-base-1.0"`.

## Acceptance
- [ ] `tools/ci/bakeoff-prompts.test.ts` (node --test) checks: exactly 10 entries, unique ids, integer seeds, the model is on the `ALLOWED_MODELS` list in `art-job.ts`, and no prompt names a real person or brand.
- [ ] `corepack pnpm gate` exits 0.
