---
id: T-1034
title: Add a play bot doc and fix the stale bot claim
kind: docs
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/qa/PLAY-BOT.md, docs/TESTING.md, docs/README.md]
---
## Goal
TESTING.md says redshift has no bot but T-0861 added redshiftClick. Move the QA play suite section to docs/qa/PLAY-BOT.md with a row per mini-game screen, the 120 s stuck rule, a pointer in TESTING.md and an index row.

Verify first that the gap still exists on master; if it does not, make no commit and report that.
