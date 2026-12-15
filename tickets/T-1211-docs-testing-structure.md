---
id: T-1211
title: TESTING.md: add story structure lint section
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
src/story/structure.test.ts (T-1203, T-1204, T-1206) is in no doc. Add a short section: unique ids, no unused content, setpiece and choice ids name real targets, extra specs checked against the bonus-game list. Acceptance: tools/ci/testing-doc.test.ts still passes. No story wording touched.
