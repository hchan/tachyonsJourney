---
id: T-1452
title: PERFORMANCE.md documents how the perf suite seeds saves
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/PERFORMANCE.md, tools/qa/perf-doc.test.ts]
---
## Goal
docs/PERFORMANCE.md names the set-pieces but not how they are reached. Add a "Seeded set pieces" section: the save key, SEED_SAVE_VERSION (2; a v1 ch12 save resets to step 0), CHAPTER_ORDER (chapters before the target count as done), the two SETPIECES entries (chapter id and step index; read tools/qa/suites/perf.ts for current values), and that a seed with no progress gives a Title with no Continue (seedHasProgress, so it uses New game). Extend tools/qa/perf-doc.test.ts (read it first; it exists) so the doc must name every SETPIECES name, chapter id and step index.
Fails first: the extended test fails until the section exists.
