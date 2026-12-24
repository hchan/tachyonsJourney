---
id: T-1750
title: ChapterStage prop test does not depend on geometry type names
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/ChapterStage.test.ts]
---
## Goal
The prop-slot test in `ChapterStage.test.ts` (around lines 238-250) checks `o.geometry.type` against names like `SphereGeometry`. That forced `propLooks.ts` to copy the type name onto its flattened spots geometry. Instead, assert each prop slot holds at least one mesh whose geometry has a `position` attribute, and keep any existing memory-returns-to-baseline assertion.

## Acceptance
- Fails first: in the worktree only (never committed), delete the `type` override line in `src/three/assets/propLooks.ts`; the old test fails and the new one passes. Restore that file before committing (`git checkout -- src/three/assets/propLooks.ts`).
- Gate green.

## Notes / DO NOT
- T-1746 is editing `propLooks.ts` in parallel; never commit any change to it. Removing the override is a later ticket.
