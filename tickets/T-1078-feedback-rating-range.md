---
id: T-1078
title: feedback load: drop out-of-range ratings; pin chapterOpening unknown id
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/feedback.ts, src/core/feedback.test.ts, src/core/chapterOpening.test.ts]
---
## Goal
feedback.ts load accepts any finite number as a rating, so 7 gets through though ratings are 1 to 3: drop such entries on load (fails-first test), keep good entries in a mixed save. In chapterOpening.test.ts add a test pinning current behaviour for a chapter id not in the list (chapter number 0); do not change chapterOpening.ts.
