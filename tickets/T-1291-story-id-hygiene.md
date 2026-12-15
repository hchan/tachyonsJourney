---
id: T-1291
title: Story id rules
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/idHygiene.test.ts]
---
## Goal
New test: beat ids unique across all chapters (if real data repeats ids on purpose, put them in KNOWN and report), tip ids clash with no fact id, every id matches ^[a-z0-9][a-z0-9.-]*$. Planted duplicates and a bad id fail. No wording or data changes.
