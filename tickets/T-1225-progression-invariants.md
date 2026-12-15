---
id: T-1225
title: Test: progression never moves backwards
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/progressionInvariants.test.ts]
---
## Goal
Run next() over seeded random saves with won and skipped outcomes. Assert completedChapters only grows, position (chapter, step) never moves earlier, and an ending once set stays set. If a real violation appears (current() resets an unknown chapter id to chapter 1, step 0 even when chapters are finished), mark that case it.fails with a comment and report; T-1226 fixes it.
