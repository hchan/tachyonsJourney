---
id: T-1477
title: PLAYTEST.md names the context-loss and matrix suite tests
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/PLAYTEST.md]
---
## Goal
docs/PLAYTEST.md ~l.104 says context-loss.ts has 'no test'; tools/qa/suites/context-loss.test.ts exists (fake-CDP tests). Change that cell to name it. ~l.105 says matrix.ts 'exports only the browser-driving matrix' with no test of its own; tools/qa/suites/matrix.ts also exports loadTitle, startFromTitle and CONFIRM_YES, and suites/matrix.test.ts exists. Update the export text and the Test cell (keep resolutions.test.ts for the layout checks). This also matches docs/TESTING.md, which already lists both test files. Doc tests to run: tools/ci/playtest-doc and play-bot-doc tests under tools/qa.
Docs only: no code, test or ticket-status edits. Docs describe only what exists. No host, IP, alias or user details. Run the doc tests that read the file named below, plus `corepack pnpm docs:planned`, then the gate; run docs-reviewer-style checks on your own diff (links, paths, commands exist).
