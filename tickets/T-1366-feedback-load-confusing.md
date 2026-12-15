---
id: T-1366
title: feedback: loadFeedback drops bad confusing notes; pin exportCode edges
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/feedback.ts, src/core/feedback.test.ts]
---
## Goal
recordConfusing rejects a negative or non-integer step but loadFeedback accepts value -1 or 1.5 for kind confusing. Make loading drop them (same rule). Pin exportCode: empty store gives "F", latest rating wins, confusing count caps at 8, a chapter at list position 36 or later is skipped. Tests fail first.
