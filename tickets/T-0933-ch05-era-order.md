---
id: T-0933
title: Ch05 era no longer reads as going back in time
kind: content
status: ready
chapter: ch05
parent: none
priority: low
size: S
model: sonnet
depends: [T-0931]
files: [src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/eras.test.ts]
---
## Goal
Ch03 and ch04 are set around "a younger star" long after the first stars; ch05's era "Early stars and planets" then reads as going back in time (science-fact-checker, 2026-12-01). Draft a ch05 era (draft for owner, ≤ 60 characters, UK spelling) that fits its story (the Goldilocks zone around our young Sun) and follows ch04 in time. Main session runs science-fact-checker.
## Acceptance
- [ ] Fails first: `eras.test.ts` gains a check that ch05's era does not contain "Early stars".
- [ ] `corepack pnpm gate` exits 0.
