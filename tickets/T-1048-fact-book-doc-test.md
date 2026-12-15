---
id: T-1048
title: Test FACT-BOOK.md against the quiz and panel text
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/factBookDoc.test.ts]
---
## Goal
Check MIN_QUIZ_FACTS, MAX_QUIZ_QUESTIONS, TAG_CHOICES, the answer feedback strings, and the panel strings (empty message, Try the fact quiz, Game tip) named in docs/FACT-BOOK.md match src/core/tagQuiz.ts and src/game/ui/FactBookPanel.ts.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
