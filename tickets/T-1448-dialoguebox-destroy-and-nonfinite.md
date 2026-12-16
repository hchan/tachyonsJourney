---
id: T-1448
title: DialogueBox ignores show() after destroy and survives a non-finite speed
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
1. `show()` after `destroy()` (DialogueBox.ts ~123-133, `beginLine` ~147) starts a 30 ms setInterval nothing clears; `next()` already checks `destroyed`. Return early from `show` when destroyed.
2. `visibleChars` (~16-19) returns NaN for a non-finite cps or elapsed, so `tick` never finishes the line. Guard with `Number.isFinite`: non-finite cps gives the full length, non-finite elapsed gives 0 (never NaN).
Fails first (fake timers): destroy then show leaves `vi.getTimerCount() === 0`, no onDone, no live-region text; `visibleChars(10, 0, Infinity, false)` and `(10, 500, NaN, false)` equal 10, and `(10, NaN, 40, false)` is finite.
