---
id: T-1445
title: QA perf clicks past the chapter opening card before waiting for the set-piece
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
After T-1444, `qa perf --local` reaches the Title click but reports "the scene never became active" for setpiece-bigbang and setpiece-wormhole. Likely cause: the chapter opening card (T-0926) is a dialog with a `Continue` button; playthrough.ts clicks it with `clickEl(cdp, '^Continue$', 'section')` and perf.ts does not. Confirm from src (ChapterOpeningCard, Director) that the card gates the first scene, then after the Title click have perf.ts click the opening-card Continue (scoped to the dialog like playthrough.ts; reuse its scope/regex rather than a new copy if exported, else a local constant) before polling `activeScene`. If the card is not the cause, stop and report what you found (read-only reasoning from source; do NOT run `qa` yourself, the main session verifies).
Fails first (perf.test.ts, source-scan like the T-1421 test, no Chrome): the set-piece path clicks the opening-card Continue before polling the scene.
