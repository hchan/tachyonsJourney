---
id: T-0821
title: MINIGAMES, GAME-DESIGN, SCIENCE-NOTES and CLAUDE.md drop the ch10 placeholder
kind: docs
status: ready
chapter: ch10
parent: T-0812
priority: normal
size: S
model: sonnet
depends: [T-0814, T-0816]
files: [docs/MINIGAMES.md, docs/GAME-DESIGN.md, docs/SCIENCE-NOTES.md, CLAUDE.md]
---
## Goal
MINIGAMES.md: Redshift Ruler section, ch10 in the scene table, ch10.redshift in the bonus list. GAME-DESIGN.md (around line 53). SCIENCE-NOTES.md: ch10 sources and tags (Lemaître 1927, Hubble 1929, H0 about 67-73 km/s/Mpc, light freed at about 380,000 years, Planck 2018). CLAUDE.md: say chapter 10 is a draft (T-0812) and drop "stays a typed placeholder until its story is approved".
## Acceptance
- [ ] minigamesDoc.test.ts and docs-planned.test.ts pass. `corepack pnpm gate` exits 0.
## Notes / DO NOT
CLAUDE.md is a shared file; this is the only ticket touching it.
