---
id: T-1490
title: CosmicCalendarPanel: test the old event's aria-expanded resets
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/CosmicCalendarPanel.test.ts]
---
## Goal
Cover src/game/ui/CosmicCalendarPanel.ts:180 (clearDetail sets the previous button's aria-expanded back to 'false'). Click 'The Sun forms', then 'The Moon forms': Sun's aria-expanded is 'false', Moon's is 'true', and exactly one role=region card exists.
Test-only: do not edit the source. Reuse the file's existing fake DOM. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
