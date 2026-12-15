---
id: T-1250
title: Chapter files and registry agree
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/registryFiles.test.ts]
---
## Goal
New test: list src/story/chapters/chNN-*.ts (not .test.ts) with readdirSync; each chNN prefix matches its position in CHAPTER_IDS, each file is imported by index.ts, and every registered chapter has a file. Read index.ts only.
Tests only; no wording or data changes. If a test goes red because of a real bug, stop and report, file no fix. Never push.
