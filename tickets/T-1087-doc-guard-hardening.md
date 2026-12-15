---
id: T-1087
title: Harden the PLAYTEST and PLAY-BOT doc guards (review minors)
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/qa/play-bot-doc.test.ts, tools/qa/playtest-doc.test.ts, docs/PLAYTEST.md]
---
## Goal
From the T-1079/T-1081 reviews. (1) play-bot-doc.test.ts ~69-73: the mutation self-test only asserts on its own replace result. Extract numbersProblems(md) and assert it reports the mutated doc. (2) Drop or derive the hard-coded kind count 15 (~line 53). (3) playtest-doc.test.ts ~76-77: match table rows with a regex like ^\| perf\s instead of includes. (4) Extend the flag guard to every flag in the run.ts usage line (--debug, --update, --reduced, --local, --remote) and document --debug in docs/PLAYTEST.md. (5) Derive the VITE_E2E suite list in the doc from run.ts instead of hard-coding it. Do not edit tools/qa/run.ts (a comment there at ~164 is stale: file separately if wanted).
