---
id: T-1296
title: TESTING.md gate row lists all gate steps
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
The gate row (line ~12) lists five steps. List the real nine in package.json order: typecheck, lint, docs:planned, depcruise, scan, test, build, size, glb-budget. testing-doc.test.ts stays green.
