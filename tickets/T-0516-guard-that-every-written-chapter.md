---
id: T-0516
title: Guard that every written chapter's game has a tip
kind: task
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: [T-0511, T-0512, T-0513, T-0521]
files: [src/story/gameTips.test.ts]
---
## Goal
Add one test across chapters: the main game of every non-placeholder chapter from ch02 on has a tip with a valid tag, 40 words or fewer and no shaming words. The test lists any chapters it skips by name.
## Acceptance
- [ ] Removing any one tip turns the test red.
