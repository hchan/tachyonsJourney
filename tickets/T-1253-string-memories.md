---
id: T-1253
title: STRING_MEMORIES shape test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/stringMemories.test.ts]
---
## Goal
New test: every key is a valid ChapterId, every entry matches the StringMemory fields and carries a valid FactTag. Vacuously green while the map is empty; red on a bad-key fixture.
Tests only; no wording or data changes. If a test goes red because of a real bug, stop and report, file no fix. Never push.
