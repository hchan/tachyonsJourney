---
id: T-1142
title: Smoke the real dist in pages.yml and harden the run.ts entry guard
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/run.ts, tools/qa/run.test.ts, docs/PLAYTEST.md, .github/workflows/pages.yml, tools/ci/pages-workflow.test.ts]
---
## Goal
From the review of T-1139 and T-1140.
1. The pages.yml smoke step rebuilds into qa-artifacts/dist, so it does not test the dist that gets uploaded. Add a --dist <dir> option (or --no-build) to tools/qa/run.ts that serves an existing build, document it in docs/PLAYTEST.md (playtest-doc.test.ts requires it), and pass it from pages.yml so the uploaded dist is the one smoked. Update pages-workflow.test.ts to assert it.
2. run.ts main guard: compare realpathSync(process.argv[1]) with fileURLToPath(import.meta.url) so a symlinked launch does not exit 0 without running (silent false green). Add a test for the helper.
3. Prefix the privacy.html base-check failure message with '--base:'.
Acceptance: new tests fail first; default runs without the flags behave as before.
