---
id: T-1042
title: Check SAVE-FORMAT.md against save.ts
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/saveFormatDoc.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
Test (in src/game, not src/core, because it reads files) that the docs/SAVE-FORMAT.md Fields table rows equal the keys of newSave(), that SAVE_VERSION, SAVE_KEY and UNREADABLE_KEY match the doc, and the settings rows match sanitiseSettings({}) keys. Fix the doc in the same ticket if real drift is found.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
