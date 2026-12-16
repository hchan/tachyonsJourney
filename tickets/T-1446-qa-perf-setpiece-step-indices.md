---
id: T-1446
title: QA perf seeds the real set-piece step indices
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/perf.ts, tools/qa/perf.test.ts]
---
## Goal
`SETPIECES` in perf.ts seeds ch01 at stepIndex 0 and ch12 at stepIndex 4, but the set-pieces are ch01 step 3 (`setpiece bigbang`, after two story steps and the ch01.spin game) and ch12 step 5 (`setpiece wormhole`; step 4 is the ch12.game minigame). So the scene never becomes active. Fix: do not hard-code; derive each stepIndex from the chapter data (import the chapter registry only if tools/qa already may; else hard-code 3 and 5) and add a test that fails if `steps[stepIndex]` is not `{kind:'setpiece', setpieceId}` for each entry (read src/story/chapters/ch01-she-said-yes.ts and ch12-you-found-me.ts as text if importing is awkward). Keep the T-1445 opening-card click (it is best-effort). Do NOT run `qa`; the main session verifies.
Fails first: the new test asserts each seeded step is the set-piece.
