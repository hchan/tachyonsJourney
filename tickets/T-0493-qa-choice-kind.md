---
id: T-0493
title: QA playthrough recognises the chapter 12 choice panel
kind: test
status: draft
chapter: ch12
parent: T-0441
size: S
model: sonnet
priority: medium
depends: [T-0445]
files: [tools/qa/helpers.ts, tools/qa/suites/playthrough.ts]
---

## Goal

Chapter 12 now opens with the fate choice (`EndingChoiceScene`). `tools/qa/helpers.ts` and `tools/qa/suites/playthrough.ts` do not know a `choice` screen kind, so the QA playthrough treats it as unknown and stalls. Teach them to recognise the choice panel (region "Choose what happens next"), pick the first option (Phase Transition path: Stays the same, then "It changes into something new"), press Continue, and carry on to the canonical ending.

## Acceptance

- [ ] the helper's screen classifier returns `choice` for the panel, with a unit test that fails first
- [ ] the playthrough passes ch12 without a stall
- [ ] `corepack pnpm gate` exits 0
