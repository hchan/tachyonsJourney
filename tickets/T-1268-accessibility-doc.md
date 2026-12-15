---
id: T-1268
title: ACCESSIBILITY doc test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/accessibilityDoc.test.ts]
---
## Goal
Read docs/ACCESSIBILITY.md. The Source column paths in the mini-game keyboard audit exist, every backticked src/ path in the doc exists, and the 44 px and 72 px figures match their constants. Model on keyboardDoc.test.ts.
Tests only; no doc, copy or code edits. Show the test red first with a planted fixture. If a doc claim is false or a real bug shows, stop and report it as a T-new-* follow-up. Never push.
