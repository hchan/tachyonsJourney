---
id: T-1451
title: TESTING.md lists every mini-game guard test and every QA suite test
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
docs/TESTING.md:36-44 lists 7 guard tests but src/game/minigames/ has ~23 `*.contract.test.ts` files (missing e.g. panelOpenInput, panelOpenPointer, a11y, finishOnce, lateResult, longFrame, midPlayTeardown, retryLive, realSpec, variantCoverage); line 21 lists three suite tests and omits matrix.test.ts (and context-loss if it gets one: only name files that exist). Add one-line rows per file (summarise from each file's header comment), and a node:test doc test (tools/ci/testing-doc.test.ts, extend if it exists) that every `*.contract.test.ts` and every `tools/qa/suites/*.test.ts` is named in TESTING.md. Docs describe only what exists. Run `node --test tools/ci/testing-doc.test.ts` for fails-first. Related: T-1161.
Fails first: the doc test names panelOpenInput.contract.test.ts and matrix.test.ts as missing.
