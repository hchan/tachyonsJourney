---
id: T-1454
title: A throwing 3D stage must not break the frame loop
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.ts, src/three/ThreeHost.stepError.test.ts]
---
## Goal
In `ThreeHost.onStep` (~371-380) a throw from `stage.update` or `renderer.render` propagates out of Phaser's poststep and repeats every frame. Wrap them: on a throw, unmount and dispose that stage once (renderer stays the host's), hide the back canvas, report once (use an existing warn path if the host has one; otherwise a single `console.warn` only if lint allows it, else skip the report). The 3D backdrop is a bonus; Phaser scenes and DOM must keep running. Silent for players (no DOM notice, no network). Follow the ThreeHost disposal rules in .claude/rules/three-render.md; the reviewer three-disposal-reviewer runs after landing.
Fails first (new test, fake stage, same fakes as ThreeHost.test.ts): update throws on poststep; nothing propagates; stage.dispose called once; canvas hidden; a second poststep does not call update again; renderer.info memory returns to its earlier value.
