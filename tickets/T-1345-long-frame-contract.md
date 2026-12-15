---
id: T-1345
title: Long-frame (hidden tab) contract for mini-games
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/longFrame.contract.test.ts]
---
## Goal
Fusion and timing/TimingRingGame.ts read time.now directly; a tab returning after 10 s could count a miss the child never saw. Give each game one 10 s frame plus a 10 s clock jump; assert no miss counted, no panel opened, no result reported. Owner decision (you decide): a hidden-tab gap is never a miss. A stub that misses on a stale clock must fail.
Test first. If a real game fails the new contract, do not grow this ticket: report a T-new-* fix follow-up and mark that game as a documented exemption with the ticket id. Private-field probes are allowed through a typed cast.
