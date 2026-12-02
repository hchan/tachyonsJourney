---
id: T-0547
title: Discoveries for light speed (ch04) and star power (ch03)
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/discoveries.ts, src/story/discoveries.test.ts, docs/SCIENCE-NOTES.md]
---
## Goal
Add two entries, in year order, with tag `established`:
- Rømer, 1676: Io's eclipses showed that light takes time to travel. Links to `ch04.fact.light-speed`.
- Eddington, 1920: stars shine by fusing hydrogen into helium. Links to `ch03.fact.star-core`.
## Acceptance
- [ ] Fails first: tests check both ids and their links, and the entry range becomes 11 to 17.
- [ ] Each `learned` text is 35 words or fewer and uses none of: fail, lose, lost, wrong, bad, game over.
- [ ] SN-006 matches the new entries.
- [ ] `science-fact-checker` passes.
- [ ] `corepack pnpm gate` exits 0.
