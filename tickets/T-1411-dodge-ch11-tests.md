---
id: T-1411
title: Cover chapter 11 in the Dodge game tests
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
DodgeGame.test.ts never uses ch11 (grep -c ch11 is 0). Add ch11 cases: hint panel on a miss, Retry with the gentler settings, no range ring, and a won result. Read DodgeGame.ts to see what ch11 changes first. Fails first: show each new test failing against a deliberately broken copy, or explain why it cannot.
