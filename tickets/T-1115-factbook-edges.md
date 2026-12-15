---
id: T-1115
title: Test: fact book edge cases
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/factBookEdges.test.ts]
---
## Goal
New test file. Cases: completed id missing from the registry ignored; duplicate completed ids give one group; inputs not mutated; with every chapter completed, shipped facts appear and numbers run 1..N with no gaps; title kept. Acceptance: dropping title or ordering by completedChapters index turns it red.
