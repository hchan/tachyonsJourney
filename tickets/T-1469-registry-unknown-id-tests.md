---
id: T-1469
title: Chapter registry tests cover chapterById and displayNumber for an unknown id
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/index.test.ts]
---
## Goal
Tests only; src/story/chapters/index.ts is a shared file, cited read-only. chapterById (index.ts:32) must return undefined for an unknown id and displayNumber (:37) must return 0 (its doc comment says so). Only known ids are tested today.
Fails first: change chapterById to `?? CHAPTERS[0]`, or displayNumber to Math.max(1, ...); both pass today.
