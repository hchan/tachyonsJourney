---
id: T-1100
title: Test: DialogueBox destroy clears typing and auto-advance timers
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.test.ts]
---
## Goal
Add vi.useFakeTimers tests: destroy mid-typing and with an auto-advance pending; assert vi.getTimerCount() === 0 and the click and keydown listeners are removed. Restore real timers in afterEach. Acceptance: deleting clearTimers() in destroy() turns the test red; restore it; gate green.
