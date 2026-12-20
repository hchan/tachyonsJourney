---
id: T-1659
title: Sort completedChapters into registry order when migrating a save
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/core/save.ts, src/core/saveMigrate.test.ts]
---
## Goal
build() keeps the written order of completedChapters while mergeProgress uses CHAPTER_IDS order. Make build() use registry order (CHAPTER_IDS.filter) so both agree. Check no snapshot relies on the old order.

## Acceptance
- migrate({version:2, chapterId:'ch03-birth-of-gamma-ray', completedChapters:['ch02-lost-and-alone','ch01-she-said-yes']}) gives ['ch01-she-said-yes','ch02-lost-and-alone'] (fails first). Whole-folder vitest src/core, typecheck, lint.
