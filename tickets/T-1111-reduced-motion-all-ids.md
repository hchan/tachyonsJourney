---
id: T-1111
title: Test: reduced-motion contract covers every MINIGAME_SCENES id
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
GAMES is a hand-kept list of 13 with a count pin and never runs ch07.game, ch08.game, ch10.game or ch11.game. Build the cases from MINIGAME_SCENES with a per-class trigger table. Acceptance: a new 'every MINIGAME_SCENES id has a case' check fails against today's list. A real failure goes in KNOWN_GAPS and the report names it for a follow-up ticket.
