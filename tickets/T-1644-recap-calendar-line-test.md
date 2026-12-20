---
id: T-1644
title: Test recapCalendarLine and the recap cap constant
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/chapterRecap.test.ts]
---
## Goal
recapCalendarLine is used by ChapterRecapCard.ts but no test calls it. The caps-at-3 test uses a literal 3 instead of RECAP_MAX_ITEMS.

## Acceptance
- One test checks the output contains the given calendar string and ends with a full stop. Do not pin the whole sentence (draft wording, owner to review). The cap test uses RECAP_MAX_ITEMS. Only the test file changes. Run whole-folder vitest src/core. Gate green.
