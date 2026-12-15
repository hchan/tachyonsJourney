---
id: T-1170
title: Fill the save tests for an unknown chapter id
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1167]
files: [src/core/save.ts, src/core/save.test.ts]
---
## Goal
From the review of T-1165. Add save.test.ts cases: (a) v2 save with unknown chapterId and ending 'big-freeze' keeps the ending; (b) v1 save with chapterId ch99-gone gives newSave(settings) and writes the backup to UNREADABLE_KEY; (c) v2 save, unknown chapterId, all chapters finished, ending null: today it loads at ch12 step 0 while Director.begin's T-0903 repair (show the ending) never runs. Pin whatever the code does today for (c) with a comment naming the mismatch, and file it as a follow-up T-new rather than changing behaviour. Also replace the bare true argument after endingsFound in the build(...) call (save.ts ~line 81) with a named constant or options object, no behaviour change.
