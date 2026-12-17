---
id: T-1478
title: TESTING.md lists the seventh docs-links check and fixes two stale lines
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
(1) The docs-links checks list (~l.99-106) has six items; tools/ci/docs-links.test.ts:171 has a seventh (no concrete tickets/T-new-<slug> placeholder in docs, README or CLAUDE.md): add it as item 7. (2) ~l.112 says a short list of known broken paths shrinks; knownBroken is empty (docs-links.test.ts:29), so say the list is empty today and must stay empty. (3) ~l.90 says 'placeholder ch10'; ch10 is a draft (src/story/chapters/ch10-the-runaway-galaxies.ts status 'draft'): say 'draft ch10'. Do not rename the hints.test.ts test. Doc tests to run: tools/ci/testing-doc.test.ts and gate-steps-doc.test.ts.
Docs only: no code, test or ticket-status edits. Docs describe only what exists. No host, IP, alias or user details. Run the doc tests that read the file named below, plus `corepack pnpm docs:planned`, then the gate; run docs-reviewer-style checks on your own diff (links, paths, commands exist).
