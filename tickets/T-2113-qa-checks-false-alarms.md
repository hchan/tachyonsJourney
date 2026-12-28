---
id: T-2113
title: Stop two false alarms in the playthrough memory check and the largest text check
kind: bug
status: ready
chapter: none
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/helpers.ts, tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts, tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts]
---

## Goal

The release dry run at f50c7802 failed in `play`, `play-reduced` and `textmax`. The game was right both times.

1. **Memory.** `ChapterMemory` takes a chapter's first settled story beat as the baseline for the whole chapter. Since T-2046 each beat stages its own backdrop, props and cast (`beatArt`), so a later beat can rightly hold more geometry than the first (ch02, ch05, ch06, ch08, ch11 and ch12 did). Compare readings within one story beat instead: chapter id plus step index, with a settled reading as the baseline of each beat.
2. **Largest text.** `measureExpr` calls a button unreachable when its edge passes the window by any amount. Chrome snaps scroll offsets to whole pixels, so at 1280x720 the third choice in chapter 12 rests at 720.08 px after it is scrolled into view, and is fully visible. Allow less than 1 px.

## Acceptance

- [ ] A test fails first: a new beat of the same chapter with more geometry is not reported as growth.
- [ ] A test shows growth between two readings inside one beat is still reported, and the message names the beat.
- [ ] The check that Title after the ending equals the first Title reading (`titleReturnLeak`) is unchanged: it is what catches a stage left behind from any beat.
- [ ] A test fails first: a button 0.08 px past the window is reachable, and one 1 px or more past it, on any side, is not. The rule is a pure function the page expression uses, so the test covers the real code.
- [ ] `corepack pnpm qa play --local` and `corepack pnpm qa textmax --local` both pass.

## Notes / DO NOT

- Do not change anything under `src/`.
- Do not loosen `panelProblems`, `memoryLeak` or `titleReturnLeak`.
- Wait for the new beat to settle before its baseline, as the chapter's first beat does now (1200 ms), or the old stage may still be counted.
