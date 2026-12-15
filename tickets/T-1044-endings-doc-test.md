---
id: T-1044
title: Check ENDINGS.md against the ending data
kind: test
chapter: none
parent: none
status: low
priority: src/game/endingsDoc.test.ts
size: S
model: sonnet
depends: []
files: [The doc's five-endings table must name all five ENDING_IDS, and the answers table must match FATE_QUESTIONS answer text and the ending each leads to. No story text changes. Fail-first: rename one ending title in a copy of the doc and see it reported.]
---
## Goal


Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
