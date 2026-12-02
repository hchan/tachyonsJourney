---
id: T-0520
title: Science review fixes - Alvarez, Patterson, ch09 dark matter tip
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: high
parent: T-0466
depends: [T-0513, T-0514]
files: [src/story/discoveries.ts, src/story/discoveries.test.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-ch12-tips.test.ts]
---

## Goal

`science-fact-checker` review of T-0513 and T-0514. Apply exactly:

1. `discoveries.ts`, Alvarez 1980, `learned`: "A huge space rock hit Earth about 66 million years ago. It helped end the dinosaurs, except for the birds." Tag stays `established`.
2. `discoveries.ts`, Patterson 1956: `factIds: ['ch07.fact.sun']` (no Earth-age fact exists; `ch07.fact.earth` is about the Goldilocks zone). `learned`: "Earth is about 4.5 billion years old. The Sun and planets formed together, close to the same time. These numbers are rounded." Tag `established`.
3. `ch09-smartest-man.ts`, tip "Pull and push" body: "Dark matter adds extra gravity that pulls galaxies together. Dark energy pushes space apart. Scientists use careful measurements to work out how much of each there is." Tag `established`.

Update tests only if they pin the old text. Do NOT run Prettier outside these files.

## Acceptance

- [ ] The three texts match exactly; every `factIds` entry resolves to a real fact (test).
- [ ] `corepack pnpm gate` exits 0.
