---
id: T-1500
title: content: play Star Kitchen (ch02.kitchen) as a step in ch02
kind: content
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1499]
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch01-ch02-outro.test.ts]
---
## Goal
Add a { kind: 'minigame', miniGameId: 'ch02.kitchen' } step after ch02.game and before the fusion facts. No new story wording; do not edit text. Add a step-order check to ch01-ch02-outro.test.ts. Note: a placed game leaves the Explore bonus panel by design (bonusGames() skips games a step names). Run vitest on affected tests and the gate; then science-fact-checker is run by the main session.
