---
id: T-1167
title: Erase save also removes the unreadable-save backup
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1165]
files: [src/core/save.ts, src/core/save.test.ts, docs/SAVE-FORMAT.md, docs/PRIVACY.md]
---
## Goal
clearSave removes only SAVE_KEY, so Erase leaves tachyons-journey.save.unreadable behind. Remove both keys, keep the same true/false return. Add a sentence to docs/SAVE-FORMAT.md; if docs/PRIVACY.md line ~14 says erase removes everything, check it is still true and do not reword the owner's privacy text beyond a minimal factual fix (note it in the report).
Acceptance: put a value in the backup key, clearSave, backup key is null; red first.
