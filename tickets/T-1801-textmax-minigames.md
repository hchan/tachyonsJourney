---
id: T-1801
title: The largest-text QA run covers every mini-game
kind: test
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, docs/TESTING.md, docs/UI-SCALE.md]
---
## Goal
`qa textmax` does not open the mini-games, so the ratio game shipped with text printed over other text at the largest size.

- Open every mapped mini-game at the largest text size (1280x720 and 1024x768), in its opening state and after one miss.
- Fail when two visible text elements overlap, or text goes under a button, or a button is outside the window and cannot be scrolled to. Compare rectangles in the page, ignoring visually hidden nodes and parents of each other.
- Known failures go in one list, each with a ticket id, so the run is green today and the list only shrinks.

## Acceptance
- Fails first: the ratio game before T-1793 is reported.
- The report lists every game that fails, with a screenshot of each.
- Runs headless and locally. Gate green.
