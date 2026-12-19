---
id: T-1529
title: Motor push mini-game scene (force on a wire)
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: M
model: sonnet
parent: T-0054
depends: [T-1528]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/story/types.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, src/game/minigames/allGames.contract.test.ts, docs/ARCHITECTURE.md, docs/REDUCED-MOTION.md, docs/ACCESSIBILITY.md, tools/qa/helpers.ts]
---
## Goal
A `MiniGameScene` for the force game, built on `src/core/force.ts` (T-1528). Not wired into a chapter yet (T-1530 does that).
- Add `'force-push'` to `MiniGameFamily` in `src/story/types.ts` (shared file, this ticket only), `SceneKey.Force = 'minigame-force'` in keys.ts, and a lazy import in lazyScenes.ts.
- Each question shows a wire with an arrow for the current, and a magnetic field (arrows for up/down/left/right, dots for out of the screen, crosses for into it). The player picks the push direction from six DOM buttons: Up, Down, Left, Right, Into the screen, Out of the screen (at least 44 px, keyboard reachable, keys 1-6 or arrows plus Enter). Root element `data-force-ui`. All readable text is DOM text, with a polite live region announcing each question and result.
- A round is `makeRound(seed, 5)`. Win after 5 correct answers. A wrong answer shows the gentle hint and the same question again; after 2 wrong answers offer Skip (no game over). Report only through the shared mini-game contract; copy the pattern from `src/game/minigames/fossils/FossilLayersGame.ts`.
- High contrast (`data-high-contrast="true"` read once in build()): white 3 px strokes on the wire, arrows and field marks. Reduced motion: no wire wobble tween, just an instant state change. Motion uses tweens or time, never per-frame increments.
- Shutdown removes listeners, timers, tweens and DOM nodes. No three.js.
## Acceptance
- Fails first: ForceGame.test.ts (same harness as FossilLayersGame.test.ts) shows that a correct pick advances, a wrong pick keeps the question and offers Skip after 2 misses, 5 correct reports a win, high contrast draws white strokes, and shutdown leaves no DOM nodes or listeners.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
