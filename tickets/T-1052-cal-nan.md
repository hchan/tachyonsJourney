---
id: T-1052
title: toCalendar(NaN) must not return month 13
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/cosmicCalendar.ts, src/core/cosmicCalendar.test.ts]
---
## Goal
toCalendar(NaN) returns month 13 with NaN fields because the clamp cannot catch NaN. Treat any non-finite input like the low clamp end (the same result as 0). Add tests: NaN and Infinity give month 1..12 with finite fields; dates only move forward; 1 Feb, 1 Mar and 1 Dec start on the right day.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
