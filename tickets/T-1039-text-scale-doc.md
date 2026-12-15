---
id: T-1039
title: Fix the text-size scale in UI-SCALE.md and ACCESSIBILITY.md and test it
kind: docs
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/UI-SCALE.md, docs/ACCESSIBILITY.md, src/game/textScaleDoc.test.ts]
---
## Goal
UI-SCALE.md ~lines 21-22 say TEXT_SCALE lives in src/core/settings.ts and maps to 100/125/150%. It is defined in src/core/save.ts (re-exported from settings) and includes max 2 (200%). ACCESSIBILITY.md ~line 134 has the same gap. Fix both docs, then add a test that reads TEXT_SCALE and checks each doc names every percentage.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
