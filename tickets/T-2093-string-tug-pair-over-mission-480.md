---
id: T-2093
title: The tug friends cover the mission line at 480x270 with normal text
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2081]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---

## Goal

At 480x270 with normal text, at the start of the string game, the two friends of the tug and the line between them are
drawn over and beside the words of the mission line. Seen while building T-2081; it looks the same before and after it.

## Acceptance

- [ ] A failing-first test: at this size the pair does not cover the mission words.
- [ ] Layouts at the other tested sizes do not change.

## Notes / DO NOT

- `tickets/done/T-1902` handled the 640x360 large and largest layouts, not this one.
