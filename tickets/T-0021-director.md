---
id: T-0021
title: Director: walk the chapter registry, save after each step
kind: feature
status: ready
chapter: all
parent: none
size: M
model: opus
depends: [T-0013, T-0015]
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
Map each StepRef to a scene, listen for the result, save, ask progression for the next step. No content logic.

## Acceptance
- [ ] A fake-runner test walks from chapter 1 to the ending stub.
