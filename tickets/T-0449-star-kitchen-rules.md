---
id: T-0449
title: Star Kitchen rules (fusion chain, seeded)
kind: feature
status: ready
chapter: ch02
parent: T-0448
size: S
model: sonnet
priority: normal
depends: []
files: [src/core/fusionChain.ts, src/core/fusionChain.test.ts]
---

## Goal

Pure seeded rules in `src/core`, with a `gentle` tuning like `startWindow` in `timingRing.ts`.

- A 5x5 grid of hydrogen tiles; pick two neighbours to fuse. H + H makes heavy hydrogen; heavy hydrogen + H makes helium-3; two helium-3 make helium-4 and give back 2 H.
- Goal: 2 helium-4 (gentle: 1).
- Seeded grid, refill so the board is never stuck, which pairs may merge, kind messages for wrong pairs.
- Science: "Stars like the Sun build helium from hydrogen in small steps, and each step lets out energy" (established). Science-fact-checker reviews these.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] tests cover every merge, that no board is ever stuck, that the same seed gives the same grid, and that gentle needs 1 helium-4
- [ ] `corepack pnpm gate` exits 0
