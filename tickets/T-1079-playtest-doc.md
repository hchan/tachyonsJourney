---
id: T-1079
title: PLAYTEST.md: list all 7 QA suites; add doc-guard test
kind: task
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/PLAYTEST.md, tools/qa/playtest-doc.test.ts]
---
## Goal
docs/PLAYTEST.md lists 5 suites but SUITES in tools/qa/run.ts has 7 (perf and textmax missing), and the VITE_E2E=1 sentence omits perf. Fix the doc: one-line rows for perf and textmax linking to docs/PERFORMANCE.md and docs/UI-SCALE.md. Add tools/qa/playtest-doc.test.ts (node --test, read run.ts as text, do NOT export SUITES or edit run.ts) asserting every suite key has a table row, every valueFlags flag is documented, every non-test tools/qa/**/*.ts has a module row, and the --cycles and --max-ms defaults match DEFAULT_OPTIONS. Include a mutated-copy self-test like the other *-doc tests. Run docs-reviewer after.
