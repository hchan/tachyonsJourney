---
id: T-1404
title: ZoneBand test: its own handlers are removed on shutdown
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Review of T-1396: the test only proves an outside listener survives. After shutdown, emit pointerdown and pointerup and assert nothing fires and dragStart is unchanged (or the input listener count equals only the outside listeners). Show it fails if teardown removes nothing.
