---
id: T-1185
title: Use the shared shame-word pattern in the story tests
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch02-ch04-tips.test.ts, src/story/chapters/ch05-ch07-tips.test.ts, src/story/chapters/ch09-ch12-tips.test.ts, src/story/glossary.test.ts, src/story/discoveries.test.ts]
---
## Goal
From the T-1179 review. These tests keep private shame-word lists that have drifted from SHAMING_WORDS in src/core/kindWords.ts. Import the shared pattern. If it flags story text, allowlist with a reason and report; do not edit story copy. Check the real paths with git grep -l 'shame' src/story first.
