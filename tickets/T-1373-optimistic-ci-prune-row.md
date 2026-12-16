---
id: T-1373
title: OPTIMISTIC-CI: ci:prune row lists --main and exit codes
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1370]
files: [docs/OPTIMISTIC-CI.md]
---
## Goal
The script table shows ci:prune [--apply] only. Add [--main <branch>] and exit codes 0, 1, 2 so the row matches the usage line in prune.ts after T-1370. exit-codes-doc.test.ts stays green.
