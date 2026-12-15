---
id: T-1081
title: PLAY-BOT.md doc-guard test
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/play-bot-doc.test.ts]
---
## Goal
The doc is correct today. Add tools/qa/play-bot-doc.test.ts (node --test, read docs/PLAY-BOT.md and tools/qa/playthrough sources as text) failing when a classifier kind has no table row or a row has no kind (15 today), or when the doc's 120 s stuck time, 20 min run limit or 20 cycles stop matching DEFAULT_OPTIONS. Include a mutated-copy self-test. Do not edit docs or sources unless a claim is already wrong.
