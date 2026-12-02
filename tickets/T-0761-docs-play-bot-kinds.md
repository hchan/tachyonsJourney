---
id: T-0761
title: TESTING.md lists the play bot's screen kinds; REMOTE-PROBE.md drops the stale stuck note
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0760, T-0770, T-0809]
files: [docs/TESTING.md, docs/qa/REMOTE-PROBE.md]
---
## Goal
Describe the play suite after T-0760: the screen kinds, the 120 s stuck rule, and how each mini-game is failed on purpose until Skip shows.
## Acceptance
- [ ] TESTING.md has a "play suite" paragraph listing every kind in `tools/qa/helpers.ts` `screen()`.
- [ ] REMOTE-PROBE.md (~line 100) points to T-0760 instead of the open "play-bot matter".
- [ ] `corepack pnpm gate` exits 0 (docs-links, docs:planned).
## Notes / DO NOT
Describe only what exists. If the remote re-run hasn't happened, say it is unconfirmed.
