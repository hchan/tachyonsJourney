---
id: T-0795
title: Keyboard-only walk of every non-mini-game step
kind: task
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/keyboardChapter.test.ts]
---
## Goal
Prove that the story, facts and choice steps of every chapter reach `onDone` or `onEnding` using only Enter or Space on the focused element. Each step must open with focus on a control.
## Acceptance
- [ ] Uses the existing scene harness for StoryScene, ResultScene and EndingChoiceScene. Delete DialogueBox's Enter branch locally and the test fails (restore it). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Skip the set pieces. Mini-games are already covered by a11y.contract. Do not edit the harness.
