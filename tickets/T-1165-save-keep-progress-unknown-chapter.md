---
id: T-1165
title: Keep progress when a saved chapter id is no longer known
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/save.ts, src/core/save.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
A v2 save whose chapterId is not in CHAPTER_IDS makes build() return null, so the player loses every finished chapter and ending found (only the backup copy survives; Director's T-0903 fallback never runs). Keep the valid completedChapters and endingsFound and ending, and point chapterId at the first unfinished id at step 0. Rewrite the existing save.test.ts case (around line 310) that pins today's behaviour. Update docs/SAVE-FORMAT.md (T-1042 tests it against the code).
Acceptance: test with {chapterId:'ch99-gone', completedChapters:[ch01,ch02], endingsFound:[x]} fails first (loads fresh), then keeps both lists.
