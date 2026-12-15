---
id: T-1262
title: Doc tests for BRANCHING, MINIGAMES and THREE-BRIDGE
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/processDocs.test.ts, docs/BRANCHING.md, docs/MINIGAMES.md, docs/THREE-BRIDGE.md]
---
## Goal
Assert minigame ids in MINIGAMES.md match minigameMap.ts and the registry, ThreeHost/ThreeStage method names in THREE-BRIDGE.md exist in src/three (read only), and ci:* commands in BRANCHING.md exist in package.json (read only). Edit a doc only where a claim is false, and report it.
Tests only (docs only edited where a claim is false, and only if the ticket lists them). If a real leak or bug turns up, do not fix it: stop, report it, and give a T-new-* follow-up. Do not touch Director.ts, copy or colours. Never push.
