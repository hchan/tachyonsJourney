---
id: T-1846
title: A won mini-game stays on screen until the player presses Keep going
kind: feature
status: ready
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: [T-1845, T-1832]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/afterFinish.contract.test.ts, src/game/minigames/keepGoing.contract.test.ts, docs/MINIGAMES.md, docs/CHAPTER-FLOW.md, docs/TESTING.md]
---
## Goal
Every mini-game writes its win line, starts `winSparkle` and calls `this.win()`. `win()` reports at once, and the Director stops the scene in that same call. So the player never sees the game's win line or sparkle, nor the science fact that the fossil, star kitchen and redshift games show on a win. Fix it once, in `MiniGameScene`.

- `win()` marks the game finished and plays the success cue at once, but holds the result. The scene stays up. A DOM button "Keep going" (`[data-keep-going]`) reports the held result once. The public method is `keepGoing()`.
- `skip()` and `unavailable()` still report at once. Shutdown and re-init drop a held result, so quitting before the press saves nothing (accepted).
- No timer moves the player on.
- **Stray presses:** only a press that starts at least 800 ms after the win counts. A key held or mashed from play, its auto-repeat, and a Space keyup whose keydown was before that or on another element do nothing. A click with no press event (assistive technology) counts after the same 800 ms. Compare event times; no polling.
- **Place:** the Hint button's place (Hint is hidden by then), using `HINT_TOP`. At least `HIT_CSS` tall. Let the label wrap so it stays inside the side room the mission line leaves.
- **Focus** moves to the button. It is not a live region; point `aria-describedby` at the game's live line, because moving focus can cut off its announcement.

## Acceptance
- [ ] New contract test over every game in `MINIGAME_SCENES`, using the harness opt-out. After a win: no result yet, one success cue, finished, Hint hidden, the button focused, still exactly one polite live region. After a proper press: exactly one result.
- [ ] Tests: a winning key held or mashed gives no result; no press gives no result however long the wait; quit and re-init give none and leave no node or listener, over two restarts; skip still reports at once.
- [ ] These fail without the change.
- [ ] `afterFinish.contract.test.ts` (it expects focus on the mission line) and the direct flow test in `MiniGameScene.test.ts` are updated on purpose, not loosened.
- [ ] Headless screenshots of every game just after a win at 1280x720 and 1024x768, normal and largest text: the win line and any fact can be read, and the button covers no words. Look also at the shared "You did it!" message, which shows for about 2 seconds; if it covers a win line, list the games in a follow-up draft ticket.
- [ ] `corepack pnpm qa playthrough --local` gets past the mini-games.
- [ ] `docs/MINIGAMES.md` and `docs/CHAPTER-FLOW.md` describe the step.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT edit `Director.ts` or the single games. If a game needs a change, file a draft ticket.
- `keepGoing()` must do nothing when no win is held, even before `init`: the test harness calls it on every results read (T-1845). Its opt-out is `holdWin: true`.
- `create()` may never have run when `win()` is called (`MiniGameScene.test.ts` does this): then mount nothing.
- Main session runs three-disposal-reviewer and a11y-ux-reviewer.
