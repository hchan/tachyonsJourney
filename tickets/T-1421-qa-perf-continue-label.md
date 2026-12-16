---
id: T-1421
title: QA perf suite clicks the Continue label that T-1415 introduced
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/perf.ts, tools/qa/perf.test.ts]
---
## Goal
`tools/qa/suites/perf.ts` (~line 167) clicks `'^Continue$'` at the Title, but since T-1415 the button reads "Continue: Chapter N, Title". The perf suite therefore gets no frame-time sample at any set piece.
1. Use `CONTINUE_RE` from `tools/qa/helpers.ts` for that click.
2. Check `tools/qa/suites/playthrough.ts` (~line 294): it is a scoped opening-card click and stays as it is. Do not edit it (not in `files:`).
Fails first (perf.test.ts): a test reads perf.ts as text and fails while an unscoped `'^Continue$'` click remains; passes after the change.
