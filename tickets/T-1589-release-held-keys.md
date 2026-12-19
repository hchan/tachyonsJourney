---
id: T-1589
title: Held steering keys are released on blur, pause and hidden tab
kind: bug
chapter: none
status: ready
priority: high
size: M
model: sonnet
parent: none
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/heldRelease.contract.test.ts, docs/TESTING.md]
---
## Goal
Dodge, String, Platformer and Zone keep "key held" flags set on keydown and cleared on keyup. Phaser's KeyboardPlugin resets its own keys on BLUR/PAUSE/SLEEP but fires no keyup, so a child holding an arrow who switches tab or opens pause keeps moving after resume. Add a protected `releaseHeldInput()` on MiniGameScene (no-op by default), called on game BLUR, scene PAUSE and SLEEP and document visibilitychange (hidden); remove those listeners in teardown. The four games override it to clear their flags. Keys only, not pointer drags.
Also: ZoneBandGame listens on `window` (~l.167), so arrows pressed in the pause menu change it. Return early when the scene is not active or the event target is inside `[role=dialog]`.
Read node_modules/phaser/skills (scenes, input) SKILL.md first.
## Acceptance
- Fails first: heldRelease.contract.test.ts, for each of the four games: keydown ArrowRight, emit game BLUR, step 500 ms, position unchanged. ZoneBandGame.test.ts: an ArrowRight whose target is inside a role=dialog element leaves the strength unchanged.
- Listeners are removed on shutdown (teardown tests stay green).
- The gate is green.
