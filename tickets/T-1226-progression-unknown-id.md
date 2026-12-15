---
id: T-1226
title: current(): unknown chapter id resumes at first unfinished chapter
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1225]
files: [src/core/progression.ts, src/core/progression.test.ts]
---
## Goal
current() resets an unknown chapter id to chapter 1, step 0 even with chapters finished; build() in save.ts resumes at the first unfinished chapter. Make current() agree. A save with an unknown id and chapters 1 to 3 finished resumes at chapter 4. Rewrite the existing falls-back-to-start test. Remove the it.fails marker from T-1225 if present (that file is T-1225 only: coordinate by reporting, edit it only if the marker exists). Red first.
