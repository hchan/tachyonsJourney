---
id: T-1571
title: QA play suite screenshots each chapter's opening card
kind: ci
chapter: all
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts, docs/qa/PLAY-BOT.md]
---
## Goal
No QA screenshot shows the chapter opening card, so nobody has seen the new quotes on screen. In the `dialog` branch, before clicking Continue (about line 300), take one `<ch>-opening-card` screenshot per chapter and report a bug if `.chapter-opening__quote` is missing. Put the once-per-chapter decision in an exported pure helper `openingCardShot(ch, seen)`.
## Acceptance
- Fails first: the helper returns a name the first time, null the second time and null for `?`.
- PLAY-BOT.md names the screenshot.
- The gate is green. No real Chrome run in tests.
