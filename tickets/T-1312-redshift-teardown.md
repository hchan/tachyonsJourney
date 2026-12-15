---
id: T-1312
title: RedshiftGame restart-twice and mid-drag shutdown tests
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/redshift/RedshiftGame.test.ts, src/game/minigames/redshift/RedshiftGame.ts]
---
## Goal
Planner: RedshiftGame has no restart test and none for shutdown mid-drag. Shut down after a card pointerdown with no pointerup, then init and create twice. Key, scene, window and DOM counts match on every start; dragFrom is -1 after a restart. Mutation check: dropping the row cleanup turns the test red. Edit RedshiftGame.ts only if the test goes red. Run three-disposal-reviewer.
