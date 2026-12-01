---
id: T-0028
title: Headless walkthrough Title to ending, with resume
kind: test
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0021, T-0022, T-0023, T-0025, T-0026, T-0027]
files: [src/game/walkthrough.test.ts]
---
## Goal
Drive Director and progression headless with every mini-game reporting skip; check save and resume at chapter 2.

## Acceptance
- [ ] `corepack pnpm gate` passes.
