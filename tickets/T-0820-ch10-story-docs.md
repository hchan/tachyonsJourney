---
id: T-0820
title: Story docs and README describe the draft ch10
kind: docs
status: ready
chapter: ch10
parent: T-0812
priority: normal
size: S
model: sonnet
depends: [T-0816, T-0817, T-0832]
files: [docs/story/CHAPTERS.md, docs/story/CAST.md, docs/story/MINIGAME-PLAN.md, README.md, docs/GAME-DESIGN.md, tickets/T-0040-*.md]
---
## Goal
Update the ch10 rows (title, era, mission, family redshift-sort, scene minigame-redshift, Ingrid's first appearance, bonus ch10.redshift). Remove "README skips chapter 10". Add a README section "# Chapter 10 - The Runaway Galaxies (draft for owner)" summarising the beats.
Also drop the `(planned)` mark on Ingrid's cast look in docs/GAME-DESIGN.md (T-0817 built it). Also remove the `(planned)` marks that point at T-0040 (CAST.md:16, CHAPTERS.md:20, MINIGAME-PLAN.md:19,43,55) and close T-0040 (this ticket authorises it): `status: done`, `parent: T-0812`, one note line "Decided 2026-12-01 (owner delegated): ch10 is The Runaway Galaxies, redshift and the expanding universe, Ingrid as guide."
CAST.md:16 and :44 still say Ingrid never appears and has no lines (awaiting T-0040): she speaks in the draft ch10 (T-0812).
## Acceptance
- [ ] docs-planned.test.ts and docs-links.test.ts pass; no `(planned)` on built items. `corepack pnpm gate` exits 0. (Main session runs docs-reviewer.)
## Notes / DO NOT
Describe only what has landed; owner approval stays pending.
