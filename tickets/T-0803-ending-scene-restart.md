---
id: T-0803
title: EndingScene tears down the previous run at the start of create
kind: bug
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
EndingScene.create never tears down a previous run: a second create without shutdown leaves the old DOM root and its button listeners, overwrites this.list and this.cards without destroying them, and adds a second once(SHUTDOWN). Match EndingChoiceScene: create calls this.teardown() first and `events.off(SHUTDOWN, this.teardown, this)` before `once`.
## Acceptance
- [ ] New EndingScene.restart.test.ts (fails on master): create, create, shutdown with a counting events fake. After the second create: 1 root and 1 SHUTDOWN listener. After shutdown: 0 roots, 0 SHUTDOWN listeners, 0 changedata-reducedMotion handlers, and the first run's list was destroyed.
- [ ] EndingScene.test.ts and EndingScene.memory.test.ts still pass; `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit EndingScene.test.ts (T-0802 owns it). Read node_modules/phaser/skills/scenes/SKILL.md first. Main session runs three-disposal-reviewer after.
