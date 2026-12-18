---
id: T-1282
title: docs-planned catches the (planned, T-NNNN) form
kind: code
chapter: none
status: dropped
priority: normal
size: S
model: sonnet
depends: [T-1279]
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts]
---
## Goal
The script only matches the exact text (planned) (about lines 58 and 111), so the comma form never gets checked. Also match (planned, (planned; and (planned  up to the closing bracket. Failing first: a fixture doc with (planned, T-0001) and a done ticket T-0001 should exit 1 and print the stale line; today it exits 0. Lands after T-1279, otherwise gate goes red.

## Outcome
Dropped: reverted, then re-landed as T-1283.
