---
id: T-1338
title: OPTIMISTIC-CI step order and table width, dispatch header comment
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md, tools/ci/dispatch.ts]
---
## Goal
Docs review: (1) OPTIMISTIC-CI.md flow step 2 (link check) precedes step 3 which takes the lock, but land.ts runs the check under the lock, so exit 5 (lock busy) wins over the bad-link exit 1; reword to once it holds the lock, before the first merge, or fold into step 3, and keep process-docs.test.ts green (edit it only if the guard needs it; it is outside files so say so in the report instead). (2) Shorten or prettier-format the land.ts and dispatch.ts rows of the script table so the table lines up. (3) dispatch.ts line 1 header comment still says node_modules symlink; change the comment only, no code change. Run docs-reviewer is not possible for builders; keep wording to what exists.
