---
id: T-1265
title: hitTarget contract: per-control matching
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/hitTarget.contract.test.ts]
---
## Goal
The contract compares per-file totals (sized count >= control count), so one sized() call or an unrelated minHeight HIT can hide an unsized control. Make matching per control where feasible; ignore hidden/checkbox/range inputs; detect role set via el.role or { role: 'button' }; collapse the now-empty ALLOWLIST block to {}. Add fixture self-checks (red first). A new real-tree hit is allowlisted with a reason and reported.
Layout and tests only: no story/science copy or colour changes. Never push.
