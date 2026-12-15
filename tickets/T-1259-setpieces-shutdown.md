---
id: T-1259
title: Setpiece shutdown and restart-twice test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/setpieces.shutdown.test.ts]
---
## Goal
Cover BigBangScene and WormholeScene with the fake-scene helpers from BigBangScene.test.ts: create, shutdown, create again. After shutdown the tween, timer and event-listener counts return to baseline on both cycles; a late timer callback after shutdown does nothing and does not throw.
Tests only (docs only edited where a claim is false, and only if the ticket lists them). If a real leak or bug turns up, do not fix it: stop, report it, and give a T-new-* follow-up. Do not touch Director.ts, copy or colours. Never push.
