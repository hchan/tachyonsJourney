---
id: T-1116
title: Test: chapter opening across the whole registry
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/chapterOpeningAll.test.ts]
---
## Goal
New test file. For every real chapter check number, title, era and calendar (non-null or explicitly null); calendar dates non-decreasing in registry order; equal yearsAgo resolves first-wins. Acceptance: flipping the earliest-event comparison turns it red. No story wording changes.
