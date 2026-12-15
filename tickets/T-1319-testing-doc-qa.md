---
id: T-1319
title: TESTING.md QA claims fixed and guarded
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/TESTING.md, tools/ci/testing-doc.test.ts]
---
## Goal
TESTING.md line ~96 says only play and context-loss get a VITE_E2E=1 build but run.ts also builds it for matrix and perf; line ~21 names only playthrough.test.ts but textmax.test.ts exists; --base, --dist and what smoke checks are not described. Fix the text. Add a test that reads the E2E suite list from run.ts (read only), requires every name in the TESTING.md sentence, and fails on the old text. Extends the T-1060 guard. Run docs-reviewer.
