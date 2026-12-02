---
id: T-0730
title: Science review - bonus tips say atom centres, outer layers, kind of atom
kind: content
status: ready
chapter: all
size: S
model: sonnet
priority: normal
depends: [T-0671]
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/bonus-games.test.ts]
---

## Goal

`science-fact-checker` review of T-0671 (pass, optional precision). Replace exactly; tags stay `established`:

1. ch02 `ch02.tip.star-kitchen` body: "Inside stars, the centres of small atoms are squeezed together to make bigger ones. Hydrogen becomes helium first, and heavier atoms come later."
2. ch04 `ch04.tip.starlight-barcode` body: "Each kind of atom soaks up its own colours of light. The dark lines in starlight show which atoms are in a star's outer layers."
3. ch04 `ch04.barcode` hint: "No worries, try again! Each kind of atom has its own pattern of lines, a bit like a barcode."

Update the test only if it pins the old text. Do NOT run Prettier outside these files.

## Acceptance

- [ ] The three texts match exactly.
- [ ] `corepack pnpm gate` exits 0.
