---
id: T-0350
title: "QA: the playthrough bot clicks Try again in the timing mini-game"
kind: test
status: done
chapter: none
parent: T-0223
size: XS
model: sonnet
depends: []
files: [tools/qa/suites/playthrough.ts, tickets/done/T-0350-qa-bot-timing-retry.md]
---
## Goal
The real `qa play --reduced` run (2026-12-01) got stuck for 120 s on `mg-timing` in ch06. After a miss, TimingRingGame ignores taps until Retry (TimingRingGame.ts:36), but the bot's `mg-timing` case only presses Space and never clicks Try again, so it never reaches the Skip offer. Click retry first, as the other cases do.

## Acceptance
- [ ] `corepack pnpm qa play --reduced` gets past ch06.
- [ ] `corepack pnpm gate` passes.
