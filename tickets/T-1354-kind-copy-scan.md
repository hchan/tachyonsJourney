---
id: T-1354
title: Shame-word check over all remaining story copy
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/story/kindCopy.test.ts]
---
## Goal
T-1185 runs SHAMING_WORDS (src/core/kindWords.ts) over only five story test files. WIN_LINES, FUSION_LINES, ZONE_LINES, ENDINGS, STRING_MEMORIES, the cosmic calendar and ending-choices text are unchecked. New test scans all of them. Existing hits go in a KNOWN list with a KNOWN-still-real check; never reword story text (owner content, report the hits in the builder report instead). A planted "You failed" line must fail the test. Owner decision (you decide): hits go in KNOWN for owner review.
