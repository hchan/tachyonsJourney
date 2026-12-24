---
id: T-1791
title: Closing a hint puts focus back in the game
kind: bug
status: done
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1770, T-1771, T-1788]
files: [src/game/minigames/hintButton.contract.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, docs/MINIGAMES.md]
---
## Goal
Closing a hint focuses the Hint button, so in games played with Space the next Space opens the hint again instead of playing. From the accessibility review of T-1788.

- Add one protected hook to `MiniGameScene`, `playFocus()`: the element to focus when play resumes, or null. The base returns null.
- `closeHint` focuses `playFocus()`, or the Hint button when it is null.
- When Escape closes the hint and focus is outside the hint panel, leave focus where it is.
- Override it with what each game's `resetAttempt` already focuses, and use the hook there too: the game area in Timing and String, Jump in the platformer, the first control in the zone game.
- `ZoneBandGame.ts`: set `aria-atomic="false"` on the status region, because `role="status"` is atomic by default and each strength change can re-read the hint.
- `docs/MINIGAMES.md`: describe the hook in one or two sentences where the hint is described.

## Acceptance
- Fails first, in each of the four games: open the hint, close it, press Space, and the game plays while the hint stays closed.
- Escape from inside the panel follows the same rule as Close. Escape from a game control leaves focus on that control.
- A game with no override still gets focus on Hint. Update the test in `MiniGameScene.test.ts` that expects Hint after Escape from a game button.
- The zone status region has `aria-atomic="false"`.
- Exactly one live region per game (`a11y.contract.test.ts` stays green and unedited).
- Gate green, including build.
