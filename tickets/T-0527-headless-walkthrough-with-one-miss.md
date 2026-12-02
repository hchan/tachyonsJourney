---
id: T-0527
title: Headless walkthrough with one miss per mini-game
kind: task
status: ready
chapter: all
size: S
model: sonnet
priority: normal
parent: T-0466
depends: []
files: [src/game/walkthrough.test.ts]
---
## Goal
Add a walkthrough case where every mini-game reports one miss, then a retry, then a skip, and the game still reaches the ending. No state is lost, and no game over appears.
## Acceptance
- [ ] The new case passes, and it fails if the second-miss skip rule is broken.
