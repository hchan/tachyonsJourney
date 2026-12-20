---
id: T-1622
title: Do not overwrite an earlier unreadable-save backup
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1621]
files: [src/core/save.ts, src/core/save.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
`keepUnreadable` (`src/core/save.ts` ~182-188) backs up save text that cannot be read, but a second unreadable load with different text overwrites the first backup. Switching between an old and a new build twice loses the first one.

Keep the first backup: if a backup already exists with different text, leave it and do nothing (or keep one extra slot if that is simpler; pick the smaller change and say which in the report). Never block play. Update `docs/SAVE-FORMAT.md` to describe what is kept.

## Acceptance
- Fails first: two unreadable loads with different text leave the first text recoverable from storage.
- Existing save tests pass unchanged.
- Gate green. code-reviewer runs before landing.
