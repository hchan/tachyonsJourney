---
id: T-0621
title: Mission line overlaps Platformer text; scale offsets; restart-twice tests
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: [T-0607]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---

## Goal

`code-reviewer` and `three-disposal-reviewer` on T-0562 and T-0571 (both now on master):

1. **Bug:** the T-0562 mission line (`MiniGameScene.ts` ~line 150, fixed `top:3rem`) overlaps Platformer's own top message (`PlatformerGame.ts` ~176, `top:12px`) and goal note (~223). The ch03 how-to-play text wraps to 2-3 lines at 640px. Fix: have the base class expose the mission-line offset (scaled, e.g. `calc(3rem * var(--ui-scale,1))`) and push Platformer's top text below it.
2. ColourPick's `padding:5rem` top (~line 80) gets the same scaling: `calc(5rem * var(--ui-scale,1))`. Assign `spec.howToPlay` directly, not through a template literal (~82).
3. `MiniGameScene.test.ts`: after two `init` + `create` cycles, and after `missed()` + `retry()`, exactly one `[data-mission]` node exists; none after shutdown. Remove the unused `attrs` variable (~390).
4. `WinMoment.test.ts`: the listener counts on `game.events` return to baseline after `destroy()`, and calling `destroy()` twice is safe. In `WinMoment.ts`, reword the header comment: `top:32%` is relative to the UI root, not the stage frame.

Dodge and String keep their text at the bottom and need no change. Do NOT run Prettier outside these files.

## Acceptance

- [ ] A test fails first: Platformer's top message starts below the mission line.
- [ ] The restart-twice and listener-baseline tests pass.
- [ ] `corepack pnpm gate` exits 0.
