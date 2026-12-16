---
id: T-1415
title: QA suites click the old Continue label and miss the chapter-naming one
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/helpers.ts, tools/qa/helpers.test.ts, tools/qa/suites/textmax.ts, tools/qa/suites/visual.ts, tools/qa/suites/playthrough.ts]
---
## Goal
T-0930 renamed the Title button to 'Continue: Chapter N, Title'. textmax.ts (about lines 130, 207), visual.ts (about 96) and playthrough.ts (about 201, 252) still click an exact ^Continue$, so textmax reports 'could not open the panel' (found by the local qa run of 2026-12-15, log ~/.scratch/qa-run-1215.log). Add a CONTINUE_RE (for example '^Continue(: |$)') in tools/qa/helpers.ts and use it in those suites. Leave the scoped opening-card clicks exact. Fails first: a test in helpers.test.ts that CONTINUE_RE matches the label the Title builds (use the Title's own continueLabel helper if it is importable without Phaser, else its documented format) and does not match 'Continue reading'. Do not start Chrome in tests.
