---
id: T-1580
title: Play QA takes the opening-card screenshot after the fade-in
kind: qa
chapter: none
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: []
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts, docs/qa/PLAY-BOT.md]
---
## Goal
The 2026-12-19 play QA caught the ch02 opening card part-way through its 600 ms opacity fade (ChapterOpeningCard.ts FADE_MS), so it looked faint. Before `shot(cardShot)` in playthrough.ts (~l.311), wait until the `.chapter-opening` element's computed opacity is 1, with a short cap (about 1500 ms), using a small exported pure helper for the wait budget. Note it in PLAY-BOT.md.
## Acceptance
- Fails first: playthrough.test.ts checks the exported helper/constant (e.g. the wait is at least 600 ms and at most 2000 ms).
- No real Chrome in tests. The gate is green.
