---
id: T-1419
title: QA matrix waits for the chapter opening card after New game
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/matrix.ts, tools/qa/suites/matrix.test.ts]
---
## Goal
Since T-0926, New game shows a chapter opening card (`.chapter-opening`, with a Continue button) before the DialogueBox is built (StoryScene.ts showOpening). `qa matrix` still waits for `.dialogue-box, button[aria-label="Skip the Big Bang"]` (matrix.ts ~line 117), so every size reports "New game did not reach a story screen". The play suite handles the card (playthrough.ts ~302).
1. Wait for `.chapter-opening, .dialogue-box, button[aria-label="Skip the Big Bang"]`, measure that as "first screen"; then, if the card is up, click its Continue (scoped to the card; use CONTINUE_RE from helpers.ts only if it fits) and wait for the dialogue box before the pause check, so old coverage stays.
2. MEASURE (~line 16): include `.chapter-opening` in the overlay selector (it uses aria-labelledby, not aria-label).
3. startFromTitle's fallback `io.click('^Continue$')` must use CONTINUE_RE (the button now reads "Continue: Chapter N, Title").
Fails first: extend matrix.test.ts to pin the selector string and the fallback regex (export constants if needed). Tests must not start Chrome. If the card fails an overlay or 44 px check at a small size, report it as a followup, do not hide it.
