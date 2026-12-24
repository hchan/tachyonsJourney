---
id: T-1761
title: Show the 3D string behind the ch12 string game
kind: feature
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1760, T-1765]
files: [src/game/minigames/string/stringStage.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/string/StringGame.three.test.ts, docs/MINIGAMES.md, docs/REDUCED-MOTION.md, docs/THREE-BRIDGE.md]
---
## Goal
Mount `StringStage` (T-1760) behind the string game. Today nothing 3D is behind any mini-game: the Director stops the story scene, and with it the 3D stage, before a mini-game starts. `docs/MINIGAMES.md` wrongly says the `wormhole` backdrop shows behind this game.

- `stringStage.ts`: a mount helper modelled on `src/game/scenes/storyStage.ts` (lazy import, `webgl2Available`, an `isCurrent` guard, silent fallback).
- `StringGame`: mount in `build()`, send a state snapshot from `update`, `tug` and the attempt reset, pass live reduced-motion changes on, and drop the reference in `onTeardown`. `ThreeHost` disposes the stage on shutdown.
- Tugs only happen before the first bead, so also restart `msSinceTug` each time a bead is reached; otherwise the extra harmonics never show. `tugs: 0` means no tug yet, so count a reached bead as a tug too.
- The `wormhole` backdrop draws its own thin string across mid-screen, behind the 2D one. If it can be mistaken for the 2D string in the screenshot, report it; do not edit the backdrop here.
- The 2D string stays the playfield. Without WebGL2, or if loading fails, the game is unchanged.
- No change to the Director, the story data or any player-facing text.
- Docs: correct the `MINIGAMES.md` String section to say what is really there, and drop its `(planned)`. Add the stage to the other two docs.

## Acceptance
- Fails first, in `StringGame.three.test.ts` with `MemoryRenderer`: playing to the win and shutting down returns memory to baseline; restarting twice leaves exactly one stage mounted; a load that finishes after shutdown mounts nothing; turning on reduced motion mid-game reaches the stage. Reaching a bead restarts the tug.
- The existing mini-game contract tests and doc tests stay green.
- Gate green, including build. three-disposal-reviewer and a11y-ux-reviewer run after landing, plus a headless screenshot to check the 3D shows through and does not compete with the 2D string.
