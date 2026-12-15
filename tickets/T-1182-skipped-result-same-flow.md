---
id: T-1182
title: Result screen: skipped gets the same kind flow as won
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.test.ts]
---
## Goal
Check that after outcome skipped the fact cards and the What did we learn recap (RECAP_HEADING) appear as DOM text exactly as after a win, with no skip-only wording. First confirm ResultScene receives the outcome; if it does not, make this a one-line guard and say so. Self-check: a stub result screen adding a You skipped line fails.
