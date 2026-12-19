---
id: T-1587
title: Ch12 echoes "Yes ... YES!" exactly and Tachyon answers "Terry"
kind: content
chapter: 12
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch12-you-found-me.ts, src/story/motifs.test.ts, src/story/lint-allow/ch11-12.ts]
---
## Goal
ch01 says "Yes ... *YES!*" but ch12 `reunion.14` says "Yes ... oh, yes!", so the bookend is weak. Set `reunion.14` to "Yes ... *YES!*" (same markup as ch01). Tera names him Terry but he never answers: add a Tachyon line `ch12.reunion.19b` right after her Terry line and before the closing/heart line: "Terry ... I like it." Keep any existing test that Tera's last line contains "Terry" passing (if it can't, STOP and report).
## Acceptance
- Fails first: motifs.test.ts checks the ch12 echo equals the ch01 line exactly, and that a tachyon line containing "Terry" follows Tera's Terry line.
- The gate is green.
