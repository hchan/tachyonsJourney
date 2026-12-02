---
id: T-0532
title: Wire the docs-planned check into the gate
kind: ci
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0518]
files: [package.json, docs/story/ENDINGS.md, docs/TESTING.md, docs/legacy/MIGRATION.md]
---

## Goal

After T-0518, `node tools/ci/docs-planned.ts` reports one finding: `docs/ENDINGS.md:37` keeps `(planned)` next to done ticket T-0445. Fix that line (describe what exists; split any genuinely planned part onto its own line). Then add a `docs:planned` script running `node tools/ci/docs-planned.ts` and include it in `gate` (and `check:post-merge` if that is where `docs-links` runs), and add one line about it to `docs/TESTING.md`. Also apply the docs review of T-0518 in `docs/legacy/MIGRATION.md`: line 22 cite `src/core/timeline.ts` for the beat timeline (T-0012); line 25 describe audio as what exists: the Web Audio synth in `src/game/audio/connectSynth.ts` resumes its AudioContext on the first user gesture (check the code and word it accurately; T-0042 was dropped). Shared file: `package.json`; no dependency changes. Do NOT run Prettier outside these files.

## Acceptance

- [ ] `node tools/ci/docs-planned.ts` exits 0 on this branch.
- [ ] `corepack pnpm gate` runs it and exits 0 (a size-step red that is already on master is acceptable only until T-0531 lands; say so if seen).
