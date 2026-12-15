---
id: T-1313
title: RatioMixerGame complete shutdown test and restart-twice
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/ratio/RatioMixerGame.ts]
---
## Goal
Planner: the shutdown test skips timers, tweens and scene listeners and has no restart-twice count check. Shut down while the lean tween runs, check timers, tweens and scene listeners are gone, then start twice more and require equal counts. Edit RatioMixerGame.ts only if red. Run three-disposal-reviewer.
