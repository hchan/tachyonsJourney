---
id: T-0790
title: Keep an unreadable save in a backup key before it is overwritten
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/core/save.ts, src/core/save.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
Today `loadSave` turns bad JSON, an unusable shape or a future `version` into `newSave()`. The next `writeSave` then wipes the original text for good, so one corrupt byte or a downgrade loses a child's progress.
## Acceptance
- [ ] Test: storage holds `'{not json'`. After `loadSave` and then `writeSave`, `tachyons-journey.save.unreadable` holds `'{not json'`. Fails today.
- [ ] Test: a `{version: 99}` save is kept the same way. A missing key writes no backup.
- [ ] A `setItem` that throws while writing the backup still returns a fresh save and never throws.
- [ ] SAVE-FORMAT.md documents the backup key. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch `src/story/types.ts` or `SAVE_VERSION`. The loader does not restore from the backup.
