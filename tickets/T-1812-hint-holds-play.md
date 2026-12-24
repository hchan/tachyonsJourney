---
id: T-1812
title: An open hint holds the game, and clicking Hint or Close is not a tap
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/panelOpenPointer.contract.test.ts]
---
## Goal
Both bugs were seen in a real headless browser.

1. **Reading the hint can lose the round.** The asked-for hint panel covers the zone game's move buttons, but play goes on behind it: in one run the miss panel replaced the hint after 2.3 seconds. A child must be able to read a hint in peace.
   - `MiniGameScene` gets a protected read-only `hintOpen` (true only while the asked-for hint is up, never for the miss panel). When the hint opens, the base also calls `releaseHeldInput()`.
   - While `hintOpen`, dodge, platformer, string and zone do not step their game state in `update()`. They may still draw. No time jump on close: the first step after closing uses a normal delta.
   - While `hintOpen`, input that acts at once is ignored too: a timing tap, a zone shot, a platformer jump (also not queued for later), and a string tug or its skip key. Look at each game's key and pointer handlers.
   - The timing orbit may keep turning; only its taps are ignored.
2. **In the timing game, clicking the Hint button counts as a tap, and clicking Close as a miss.** Its full-screen `zone.on('pointerdown')` also fires for a click on a DOM button above the canvas. Phaser's scene-level `this.input.on('pointerdown', ...)` does not: `InputPlugin.js` near line 1070 emits it only when `pointer.downElement` is the game canvas. Use that instead of the zone, and take it off again on teardown.

## Acceptance
- Fails first, one test per moving game: open the hint, run several seconds of `update()`, and the game state, misses and progress are unchanged; close it, and play goes on.
- Fails first: a tap in the timing game while the hint is open changes nothing; a tap after closing counts.
- A test that the timing game listens on the scene input, not on a zone, and removes the listener on shutdown.
- Every way of ending the hint (Close, Escape, the Hint button again, a win) lets play go on.
- `PlatformerGame.ts` stays within `pointerOnly.contract.test.ts` (its pattern also matches words such as "touchdown" in comments).
- Gate green. three-disposal-reviewer reviews it.
