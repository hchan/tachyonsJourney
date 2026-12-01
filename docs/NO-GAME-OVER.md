# No game over

CLAUDE.md promises that nobody can lose for good. `src/game/noGameOver.test.ts` guards it. Audit done under T-0079.

| Rule | Where it lives | Covered by |
| --- | --- | --- |
| A result is only `won` or `skipped`; there is no losing outcome | `MiniGameResult` in `src/story/types.ts` | Test 1 (type level), test 6 (text scan) |
| A failed attempt reports nothing; the child may retry | `MiniGameFlow` | Test 2 |
| A skip is offered after 2 fails and reports once | `skipOffered`, `MiniGameFlow` | Test 2, test 3 (worst child) |
| The whole game can be finished by failing every mini-game twice and skipping | `Director`, `progression` | Test 3 (no step starts twice) |
| Hint: every mini-game spec carries a `hint` string shown with Retry | `MiniGameSpec.hint`, `attemptPanel` | Not in the walk. Whether each game shows it: `(planned)`, see follow-up "minigames use shared attempt panel" |
| Exit keeps your place | `Director.exitToTitle` then `begin` | Test 4 (every step) |
| Erase keeps settings; New game starts at chapter 1 step 0 | `Director.eraseSave`, `newGame` | Test 4 |
| Erase asks first | Title erase goes through `openConfirm` (`src/game/ui/ConfirmDialog.ts`) in `src/game/scenes/TitleScene.ts` before `Director.eraseSave` | `src/game/scenes/TitleScene.test.ts` ("erases after Yes and rebuilds the list", "asks before New game replaces progress"), `src/game/ui/ConfirmDialog.test.ts` |
| Menu always available | Menu button from `mountPauseMenu` (`src/game/ui/PauseMenu.ts`), wired in `src/game/shell.ts`; it pauses and resumes the Director and is hidden only on the Title scene | `src/game/ui/PauseMenu.test.ts`, `src/game/shell.test.ts` ("Menu pauses once; Exit then Yes goes to the title", "hides the Menu button while Title is active") |
| Storage failure never blocks | `writeSave`, `loadSave`, `clearSave` never throw | Test 5 |
| No losing words in the source | `src/` non-test files | Test 6 |

Notes:
- The text scan ignores the phrase "no game over" so comments that state the rule are allowed.
- Mini-games register through `miniGameScenes`; the walk uses the real `MiniGameFlow`, so any new kit that reports through the contract is covered.
- Not covered: the real Phaser scenes (the walk uses a fake runner).
