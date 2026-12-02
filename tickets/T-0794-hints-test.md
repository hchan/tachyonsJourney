---
id: T-0794
title: Test that every mini-game hint is kind, distinct and short
kind: task
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/hints.test.ts]
---
## Goal
`chapters-1-4.test.ts` checks the "try again" cue only for ch02-ch04. Cover every chapter's `miniGame`, `extraMiniGames` and placeholder ch10.
## Acceptance
- [ ] Each hint is non-blank, differs from `howToPlay`, matches `/try again/i` and has at most 30 words.
- [ ] Remove any one hint's "try again" locally and the test fails (restore it). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit chapter text. A hint that fails goes in a named `KNOWN` list, plus a `T-new` content draft for the owner.
