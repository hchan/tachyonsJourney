---
id: T-1220
title: Setpiece reduced-motion contract: close vacuous gaps
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/reducedMotion.contract.test.ts]
---
## Goal
From the review of T-1218. (1) Fakes for add.* objects must record setPosition, setScale, setAngle, setDisplaySize and x/y writes; BigBangScene.ts update() moves the scream every frame and the test cannot see it. (2) Remove onUpdate from ALLOWED_KEYS and run recorded tween onComplete and delayedCall callbacks so motion started there is reached. (3) Assert probe.started > 0 in the switch-off test. (4) Give the camera proxy a set trap (zoom, scrollX) and add startFollow to CAMERA_MOTION. Red first: a stub that moves in update(), one using onUpdate, and one starting a tween in onComplete must each be flagged. If a real setpiece now fails, allowlist with a reason and report; do not edit scene code.
