# No game over

CLAUDE.md promises that nobody can lose for good. `src/game/noGameOver.test.ts` guards it. Audit done under T-0079.

| Rule | Where it lives | Covered by |
| --- | --- | --- |
| A result is only `won` or `skipped`; there is no losing outcome | `MiniGameResult` in `src/story/types.ts` | Test 1 (type level), test 6 (text scan) |
| A failed attempt reports nothing; the child may retry | `MiniGameFlow` | Test 2 |
| A skip is offered after 2 fails and reports once | `skipOffered` (`FAILS_BEFORE_SKIP = 2`), `MiniGameFlow` | Test 2, test 3 (worst child), `src/game/minigames/attemptPanel.test.ts` |
| A win waits on screen and is reported, so saved, only when the child presses "Keep going" | `MiniGameFlow`, `keepGoing()` in `src/game/minigames/MiniGameScene.ts` | `src/game/minigames/keepGoing.contract.test.ts` |
| The whole game can be finished by failing every mini-game twice and skipping | `Director`, `progression` | Test 3 (no step starts twice) |
| Hint: every mini-game spec carries a `hint` string, shown with Retry from the first miss, or on request from the start with the Hint button | `MiniGameSpec.hint`, `src/game/minigames/attemptPanel.ts` | `attemptPanel.test.ts`, `MiniGameScene.test.ts`. Not in the walk (fake runner) |
| Exit keeps your place | `Director.exitToTitle` then `begin` | Test 4 (every step) |
| Erase keeps settings; New game starts at chapter 1 step 0 | `Director.eraseSave`, `newGame` | Test 4 |
| Erase asks first | Title erase goes through `openConfirm` (`src/game/ui/ConfirmDialog.ts`) in `src/game/scenes/TitleScene.ts` before `Director.eraseSave` | `src/game/scenes/TitleScene.test.ts` ("erases after Yes and rebuilds the list", "asks before New game replaces progress"), `src/game/ui/ConfirmDialog.test.ts` |
| Menu always available | Menu button from `mountPauseMenu` (`src/game/ui/PauseMenu.ts`), wired in `src/game/shell.ts`; it pauses and resumes the Director and is hidden only on the Title scene | `src/game/ui/PauseMenu.test.ts`, `src/game/shell.test.ts` ("Menu pauses once; Exit then Yes goes to the title", "hides the Menu button while Title is active") |
| Storage failure never blocks | `writeSave`, `loadSave`, `clearSave` never throw | Test 5 |
| No losing words in the source | `src/` non-test files | Test 6 |

## The attempt flow

A mini-game calls `missed()` on `MiniGameScene` when the child misses. It records the fail and mounts one shared DOM panel (`buildAttemptPanel`, role `status`), then moves focus to Try again. `panelState(failedAttempts, finished, { asked })` decides what shows:

| Misses so far | Panel shows |
|---|---|
| 0 | Nothing, until the child presses the "Hint" button |
| 0, Hint pressed | The spec's hint and tip only, with "Close": no Try again, no Skip. Not a miss |
| 1 | "Nearly! Have another go.", the spec's hint, "Try again" |
| 2 or more | The same, plus "Skip for now" |
| Finished (won or skipped) | Nothing. A won game shows its separate Keep going button ([After a win](#after-a-win)) |

"Try again" resets the attempt and hides the panel (`retry()` calls `update(0, false)`); the fail count in `MiniGameFlow` is kept, so the next miss shows the panel again, with Skip once there have been two. "Skip for now" reports `skipped`. Misses go through `missed()` in the Fusion, Ratio, Platformer, Timing, Dodge, Zone, ColourPick, Redshift, Kitchen, Barcode, Fossils, Force and Spin games (Spin only on its second miss). The string game (`StringGame`) and the placeholder (`PlaceholderMiniGame`) never miss: the placeholder reports skipped on Continue (chapter 10 has the Redshift Ruler; the placeholder is only a fallback).

### Free first miss

Some games forgive the first miss in each attempt: it shows a hint and does not call `missed()` (no fail cue, no panel, nothing reported); the second miss does. The free miss comes back after Try again and after a restart of the scene. `src/game/minigames/freeFirstMiss.contract.test.ts` drives it, and every mini-game scene class must be listed there as either free or exempt with a reason. The per-game lines are in [MINIGAMES.md](MINIGAMES.md#free-first-miss).

Notes:
- The text scan ignores the phrase "no game over" so comments that state the rule are allowed.
- Mini-games register through `miniGameScenes`; the walk uses the real `MiniGameFlow`, so any new kit that reports through the contract is covered.
- Not covered: the real Phaser scenes (the walk uses a fake runner).

## After a win

A won game stays on screen with a "Keep going" button, and no timer moves it on. In the story the win is saved only when that button is pressed: exiting to the Title or closing the page before then saves nothing, and the same step starts again next time. A skip needs no press: it is reported at once. Bonus mini-games never write the save. Focus, keys and the 800 ms wait are in [KEYBOARD.md](KEYBOARD.md#after-a-win).
