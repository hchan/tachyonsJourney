---
id: T-1297
title: RELEASE-CHECKLIST gate list and dropped e2e step
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/RELEASE-CHECKLIST.md]
---
## Goal
Line ~10 has the short gate list; make it the real nine steps from package.json. Line ~78 names corepack pnpm e2e (planned, T-0093 and T-0096), both dropped and no e2e script exists. Owner decision (you decide): replace it with corepack pnpm qa smoke --local, as documented in docs/PLAYTEST.md. No pnpm e2e left in docs/.
