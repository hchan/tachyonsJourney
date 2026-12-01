---
id: T-0453
title: Fossil Layers rules (ordering judge)
kind: feature
status: ready
chapter: ch08
parent: T-0448
size: S
model: sonnet
priority: normal
depends: []
files: [src/core/fossilLayers.ts, src/core/fossilLayers.test.ts]
---

## Goal

Pure rules: a fossil table with rounded ages, a placement judge, the oldest-at-bottom check, seeded. Gentle uses 3 fossils.

Proposed ages (science-fact-checker reviews these): trilobite about 500 million years ago; Dimetrodon about 280 million; Stegosaurus about 150 million; T. rex about 67 million; mammoth under 1 million.
Science: "Lower rock layers are usually older, so fossils deeper down usually lived earlier" (established).
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] tests for ordering, determinism and gentle
- [ ] `corepack pnpm gate` exits 0
