---
id: T-0571
title: Show a short win moment when a mini-game is won
kind: feature
status: ready
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts, src/story/winLines.ts, src/story/winLines.test.ts, src/main.ts, docs/REDUCED-MOTION.md]
---
## Goal
When a game is won, show a kind DOM line ("You did it!") for about 1.8 s, then fade it out. Trigger it from `SOUND_CUE_EVENT` with the `'success'` payload on `game.events`. Mount it on `uiRootFor(game).el`, so it outlives the mini-game scene. Copy it from `createSoundCaption`: the same options it takes in, `role="status"` with `aria-live="polite"`, and timers passed in so tests can control them. The lines are data in `src/story/winLines.ts`. Fade in with an opacity CSS transition and a small rise. With reduced motion on (registry `reducedMotion`), show and hide it with no movement. Read `node_modules/phaser/skills/events-system/SKILL.md` first.
## Acceptance
- [ ] Tests: `'success'` shows one line. `'fail'` and `'skip'` show nothing. Only one line is visible at a time, and it is removed after the hold. `destroy()` removes the node and the listener.
- [ ] A reduced-motion test checks that the line has no transform or transition.
- [ ] One fade with no flashing, and no red colours. Placed away from the sound caption at the top centre.
- [ ] Wired once in `src/main.ts` and destroyed on game `DESTROY`.
- [ ] `docs/REDUCED-MOTION.md` gets one line.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
## Notes / DO NOT
Do not edit `MiniGameScene.ts` (T-0562) or `Director.ts`.
