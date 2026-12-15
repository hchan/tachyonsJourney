---
id: T-1227
title: Chapters jumped over by a bad step index are not marked finished
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1226]
files: [src/core/progression.ts, src/core/progression.test.ts]
---
## Goal
DRAFT for owner. An out-of-range step index or empty chapter moves the player on but the chapter is never added to completedChapters, so its bonus games stay locked and the all-finished check never passes (see T-1172). Owner question: should a jumped chapter count as finished? Red first: stepIndex 999 through next() should list chapter 1 as finished, if the owner says yes.

Owner said "you decide" (2026-12-15). Decision: yes, a jumped-over chapter counts as finished (nobody loses progress).
