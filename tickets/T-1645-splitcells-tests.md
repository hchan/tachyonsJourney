---
id: T-1645
title: Edge-case tests for splitCells and parseLicences
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/licences.test.ts]
---
## Goal
splitCells is exported but only tested indirectly. Cover: empty cells, extra spaces, an escaped pipe at the end of a cell, a lone backslash not before a pipe, CRLF line endings in parseLicences, and a row with fewer than 5 cells being skipped.

## Acceptance
- About 6 new assertions pass. Nothing writes LICENSES.md. Only the test file changes. Gate green.
