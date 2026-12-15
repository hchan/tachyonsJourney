---
id: T-1205
title: A Director-driven chapter exit keeps renderer memory at baseline
kind: test
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1201]
files: [src/game/Director.memory.test.ts]
---
## Goal
Start ch01 under the real Director with the MemoryRenderer and TestView fakes, let it move through story, mini-game and the next chapter, then compare memory and materials to the value before the chapter. Today every memory test triggers scene shutdown by hand. If the fake scene manager from Director.test.ts must be shared, put it in a helper under src/game/testing/ (new file), not in Director.ts. Red first: a temporary stage that skips dispose on the second mount must fail. Run three-disposal-reviewer.
