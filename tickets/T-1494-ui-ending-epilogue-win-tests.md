---
id: T-1494
title: ui tests: EndingsFoundList live summary, EpilogueCards hidden spans, WinMoment rise
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingsFoundList.test.ts, src/game/ui/EpilogueCards.test.ts, src/game/ui/WinMoment.test.ts]
---
## Goal
Test-only; do not edit sources. Cover:
1. EndingsFoundList.ts:33-34: the summary `p` (find it by tag, not wording) has role 'status' and aria-live 'polite'.
2. EpilogueCards.ts:43,50: every `span` in a card has aria-hidden 'true' (the tier and state are already in the item's aria-label).
3. WinMoment.ts:98: right after the success event the transform is 'translateY(0.75rem)' (the fake style starts with transform ''; confirm the assertion fails without the line).
4. WinMoment.ts:103: after the hold, as the fade-out starts, the transform is 'translateY(0.75rem)' again.
Show each new assertion fails when the source line is removed (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop it. Run the files with vitest, then the gate.
