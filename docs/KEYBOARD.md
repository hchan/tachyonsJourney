# Keyboard

Every key the game reads, screen by screen, as built. Source of truth: the scenes in `src/game/scenes`, the panels in `src/game/ui` and the mini-games in `src/game/minigames`. The held-key rule is tested by `src/game/minigames/heldKey.contract.test.ts`. Keys cannot be remapped.

## The held-key rule

- Confirm, fire and answer keys act once per press. A held key sends auto-repeat keydowns (`event.repeat` is true); the game ignores them. This covers Enter, Space, the launch keys, the number picks and the arrow keys that answer a question.
- Movement, steering and step keys may keep acting while held (walking, steering, jumping, a strength step). Each is listed below as "holds".
- On a focused button, an auto-repeating Enter or Space is cancelled (`preventDefault`) so the button does not click twice. The same guard is in the pause menu's buttons, the Confirm dialog (`ConfirmDialog.ts`), the Ending choice answers and the fatal-error message's Try again button (`FatalMessage.ts`), so a held Enter or Space cannot click one. The chapter opening card and the dialogue box ignore auto-repeat outright.
- The pause keys (Escape and P) act once per press: auto-repeat neither opens nor closes the pause menu.

## Everywhere

| Key         | Where                                                                                                                                                                | What it does                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Tab         | Each panel in the Escape row below, and the pause menu                                                                                                               | Moves focus; focus stays inside that panel or dialog        |
| Shift+Tab   | Each panel in the Escape row below, and the pause menu                                                                                                               | Moves focus backwards, wrapping inside that panel or dialog |
| Enter/Space | A focused button                                                                                                                                                     | Clicks it (the browser's own behaviour)                     |
| Escape      | Chapter Select, Cosmic Calendar, Credits, Fact Book, Word Book, Discoveries, Friends, Explore, Tag Quiz, Recap Quiz, Bonus Games, Feedback, Settings, Confirm dialog | Closes the panel or dialog                                  |
| Escape or P | Pause menu button is shown, nothing typed in a text field                                                                                                            | Opens the pause menu; a held key's auto-repeat is ignored   |
| Escape      | Pause menu open, focus inside it                                                                                                                                     | Closes the pause menu; a held key's auto-repeat is ignored  |

The mini-game attempt panel (`attemptPanel.ts`) is a group, not a dialog, and has no Tab handler. Tab and Shift+Tab move focus on in the page's own order, past the panel. `MiniGameScene.ts` handles only Escape there.

## Story screens

| Screen               | Keys                                                            | What they do                                                                                                                                                                        |
| -------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chapter opening card | Enter, Space                                                    | Finish the card; Tab keeps focus on its one button                                                                                                                                  |
| Dialogue box         | Enter, Space                                                    | Finish the line. Once it is done, if words are still below the box, a press (click, Enter or Space) scrolls down to them first, keeping the last line read at the top, and only then moves on. A line that moves on by itself keeps its timing. Works with focus on the box or on the page body (after a click on the canvas), not while another dialog is open; ignores auto-repeat |
| Big Bang, Wormhole   | Enter, Space                                                    | Focus lands on Skip; a press counts only after a fresh keydown on Skip, auto-repeat is cancelled, and a key held from the previous screen does nothing. Mouse and touch always work |
| Ending choice        | Enter, Space                                                    | Pick the focused answer; auto-repeat is cancelled                                                                                                                                   |
| Ending screen        | Escape                                                          | On the journey card's Close journey button: closes the card (once per press) and focuses Try another ending. Anywhere else: opens the pause menu, and the card stays                |
| Result screen        | Enter, Space                                                    | Continue (unless the Continue button has focus, then its own click)                                                                                                                 |
| Settings             | ArrowRight, ArrowUp / ArrowLeft, ArrowDown on the volume slider | Volume up or down by 5. The text-size radios are one Tab stop (the checked radio)                                                                                                   |

## Mini-games

Mini-game ids map to scenes in `src/game/scenes/minigameMap.ts`. Chapters without an entry use the placeholder scene (no keys beyond the buttons).

| Scene (ids)                             | Keys                                                            | What they do                                                                                                                                                 |
| --------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spin pair (`ch01.spin`)                 | ArrowUp, ArrowDown, ArrowLeft, ArrowRight                       | Answer with that spin; once per press                                                                                                                        |
| Dodge (`ch01.game`, `ch11.game`)        | Arrow keys                                                      | Steer; holds                                                                                                                                                 |
| Fusion (`ch02.game`)                    | H, L                                                            | Tap Harry, tap Helen; once per press                                                                                                                         |
| Star kitchen (`ch02.kitchen`)           | Arrow keys; Enter or Space; Escape                              | Move between tiles (holds); pick on a focused tile (once per press); Escape puts a picked tile back                                                          |
| Platformer (`ch03.game`, `ch08.game`)   | Left or A; Right or D; Space, Up or W                           | Walk left; walk right (hold); jump (a held jump key may jump again)                                                                                          |
| Colour pick (`ch04.game`)               | 1, 2, 3, 4, 5, 6; Enter, Space on a focused button              | Pick that particle (once per press); choose the focused one; auto-repeat cancelled                                                                           |
| Star barcode (`ch04.barcode`)           | 1, 2, 3, 4; Enter                                               | Toggle an element; check the answer; both once per press                                                                                                     |
| Zone band, hold mode (`ch05.game`)      | Left, Right arrows; Enter or Space on a focused steer button    | Steer while held                                                                                                                                             |
| Zone band, push mode (`ch07.game`)      | Left or Down; Right or Up; Enter or Space                       | Strength down; strength up (holds); fire (once per press)                                                                                                    |
| Timing ring (`ch06.game`)               | Space                                                           | Tap the ring; once per press                                                                                                                                 |
| Ratio mixer (`ch09.game`)               | M, N; E, R; Enter                                               | Matter up, down; energy up, down (these four hold: one step per keydown); mix (once per press). Enter or Space on a focused button presses it once per press |
| Motor push (`ch09.force`)               | 1, 2, 3, 4, 5, 6; ArrowUp or ArrowLeft; ArrowDown or ArrowRight | Pick that push (once per press); move focus back or forward (holds)                                                                                          |
| Redshift (`ch10.game`, `ch10.redshift`) | ArrowLeft, ArrowRight; Enter                                    | Move the selected card (holds); check (once per press)                                                                                                       |
| Fossil layers (`ch08.fossils`)          | ArrowUp or ArrowLeft; ArrowDown or ArrowRight; Enter or Space   | Move focus back or forward (holds); pick on the focused button (once per press)                                                                              |
| String path (`ch12.game`)               | ArrowUp, ArrowDown; Space or Enter; S                           | Bend the string (holds); tug (once per press); skip the opening                                                                                              |

In the string path, Space, Enter and S are ignored when focus is on a button or text field, so they do not double a click.
In the ratio mixer, redshift and star barcode games, Enter is ignored when a game button has focus, so the button's own click is the only action.

## Winning by keyboard alone

`src/game/minigames/keyboardWin.contract.test.ts` (T-1343) proves every scene in `MINIGAME_SCENES` can be won with key events only. Each scene has a key script: a small bot that reads the scene's own state and the pure core rules, then presses keys, holds arrows for steering games (Dodge, Platformer, Zone hold, with `hold` and `release`), and steps the clock for timed games (Timing, String, Zone, Dodge). The game must report `won`; no pointer event and no click on a node is used (a key on a focused button is the browser's own click, which the harness copies). The script does not press Keep going: reading the results makes the harness call `keepGoing()`, and the key press on that button is tested in `keepGoing.contract.test.ts` (see [After a win](#after-a-win)). The Skip button is a safety net, not a win. A made-up pointer-only scene must fail the check, and `contractIds.test.ts` fails if a scene has no row.

A game that cannot be won by keyboard goes on the test's row as an exemption with a reason, the ticket id and a `T-new-*` fix ticket. Today no scene is exempt.

## After a win

A won game does not move on by itself. It stays on screen with a "Keep going" button where Hint was: at the top right in larger windows, and in the top-left corner, level with Menu, in windows up to 1023px wide or up to 575px tall ([UI-SCALE.md](UI-SCALE.md#mini-game-buttons-in-small-windows)). The result is reported, and the win is saved, only when that button is pressed (T-1846; `src/game/minigames/keepGoing.contract.test.ts`).

- **Focus:** Keep going takes focus when the game is won, so Enter or Space presses it. If a modal dialog is open at that moment, focus stays in the dialog and moves to Keep going once the last open dialog closes (T-1865). A press on Keep going while a dialog is open is ignored, and a mouse or touch press on it does not take the dialog's focus.
- **The wait:** only a press that starts at least 800 ms after the win counts (`KEEP_GOING_WAIT_MS` in `MiniGameScene.ts`). For a win behind a dialog, the wait starts again when the last dialog closes. Auto-repeat is ignored, so a key held from play does nothing. Space, which clicks on release, also needs its keydown to be on the button and in time.
- **Mouse, touch, pen and assistive technology:** a tap or click is held to the same 800 ms wait.
- **Leaving:** exiting to the Title before pressing it drops the win: nothing is saved, and in the story the same step starts again next time.
- **Skip for now** needs no Keep going: it reports at once.

## After a miss

- **Try again:** the attempt panel hides and focus moves to the Hint button (`retry()` in `MiniGameScene.ts`, T-1148; `allGames.contract.test.ts` checks focus is on a visible control in every mini-game). The timing, platformer, string and zone games then move focus to their own control (`resetAttempt`), so a Space press right after Try again acts on the game and does not toggle Hint (T-1150; `heldKey.contract.test.ts`).
- **Words that do not fit:** the panel's words scroll in their own block above its buttons (`attemptPanel.ts`, T-1834). While some of the words are out of view, that block is a keyboard stop named "Hint and tip", or "Hint" when there is no tip. Shift+Tab to it from the buttons, then scroll with ArrowUp, ArrowDown, Page Up, Page Down, Home, End or Space. Those keys and Enter stay with the words, so the game does not act on them. When all the words fit, the block is not a stop. The panel opened with the Hint button works the same way.
- **Skip for now:** with Skip focused, one Enter press, even with auto-repeat, sends exactly one `skipped` result with the real `failedAttempts` and clicks Skip once (T-1147; `skipKeyboard.contract.test.ts`, every mini-game).
- **Mouse, touch and pen:** the game has no mouse-only or touch-only listeners. Input goes through pointer events, click, keys or Phaser `pointer*` events. `src/game/minigames/pointerOnly.contract.test.ts` scans non-test files in `src` and fails on `mousedown`, `touchstart` and the like (one allowlisted audio-unlock listener in `connectSynth.ts`; T-1157, T-1159).
