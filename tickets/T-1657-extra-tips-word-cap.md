---
id: T-1657
title: Check every extra mini-game tip for word cap and kind wording
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/gameTips.test.ts]
---
## Goal
gameTips.test.ts only checks ch.miniGame.tip. Loop the same checks (40-word cap, no shaming words) over [miniGame, ...extraMiniGames] for every chapter. Any real tip that fails goes in a KNOWN list with a comment; do NOT rewrite story text (it is the owner's). Test file only.

## Acceptance
- Planted chapter with an extra spec 41-word tip is flagged (fails first). Whole-folder vitest src/story, typecheck, lint.
