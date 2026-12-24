# Chapter flow

Scope: the path a player takes through one chapter, from the opening card to the next chapter, and what the save remembers on the way. Source of truth: `src/game/Director.ts`, `src/core/progression.ts`, `src/game/scenes/StoryScene.ts`, `src/game/scenes/ResultScene.ts`, `src/game/minigames/MiniGameScene.ts` and `src/game/minigames/attemptPanel.ts`. Status: current; anything not built yet is marked `(planned)`.

## Who runs what

The Director walks `CHAPTERS` (`src/story/chapters/index.ts`, in display order) and is the only code that starts or stops chapter scenes. A chapter is a list of steps (`StepRef`). Each step maps to one scene through `sceneForStep`:

| Step kind  | Scene                                                      | Notes                                                                |
| ---------- | ---------------------------------------------------------- | -------------------------------------------------------------------- |
| `story`    | `StoryScene`                                               | Dialogue beats over a starfield or 3D backdrop                       |
| `setpiece` | `WormholeScene` for `wormhole`, else the Big Bang scene    | `bigbang` is the default for any other id                            |
| `minigame` | The scene named for the mini-game id, else the placeholder | Mini-game scenes load lazily (`src/game/scenes/lazyScenes.ts`)       |
| `facts`    | `ResultScene`                                              | Fact cards one at a time, plus the recap card on the last facts step |
| `choice`   | `EndingChoiceScene`                                        | Chapter 12 only; see [ENDINGS.md](ENDINGS.md)                        |

Each scene gets a start data object with an `onDone` (or `onFinish`) callback. The Director ignores a stale or repeated report, so a step finishes once. Chapter 1, for example, runs: two story beats, the SpinPair game (`ch01.spin`), a facts step, the Big Bang set piece, a story beat, a facts step, the chapter mini-game (`ch01.game`), a closing story beat.

## Step by step

1. **Opening card.** Before the chapter's first `story` step only, `StoryScene` shows `ChapterOpeningCard`: "Chapter N: title", the era, and "On the cosmic calendar: <date>" once the calendar chunk has loaded (a failed load leaves the card without the date). It fades in unless reduced motion is on. Continue, Enter or Space moves on; focus starts on Continue. The data comes from `chapterOpening` in `src/core/chapterOpening.ts`.
2. **Beats.** `DialogueBox` shows the step's lines as DOM text. When the last line is done the step finishes.
3. **Set pieces.** A `setpiece` step plays its scene, then finishes. If a set-piece chunk fails to load, the Director's lazy runner skips it so the story carries on.
4. **Fact cards.** A `facts` step shows one card at a time ("Fact 2 of 3"), each with its tag in words (`established`, `best-idea` or `what-if`). The button reads Next, then Continue on the last card. On the last card of the chapter's last `facts` step, `ChapterRecapCard` also appears under it: "What did we learn?", up to three fact titles with their tags, and the cosmic calendar line. The recap is not a separate step and has no quiz of its own. A facts step with no resolvable cards finishes at once.
5. **Mini-game.** A `minigame` step starts a `MiniGameScene` with a `MiniGameInit` (the chapter's settings and a seed). The Hint button is always there. It shows only the hint and tip, never counts as a miss, and has a Close button.
6. **Attempt panel.** A miss shows the shared kind panel (`attemptPanel.ts`): "Nearly! Have another go.", the hint, Try again and Try it easier. Skip for now appears from the second miss (`FAILS_BEFORE_SKIP` is 2). Try it easier switches the rest of the run to gentle tuning and retries. After Try again, focus moves to the Hint button. A keyboard Skip sends exactly one `skipped` result ([KEYBOARD.md](KEYBOARD.md#after-a-miss)). Nobody can lose for good; see [NO-GAME-OVER.md](NO-GAME-OVER.md).
7. **Result.** The mini-game reports exactly one `MiniGameResult`: `outcome` is `won` or `skipped` (there is no `lost`), with `failedAttempts`. A win is reported only when the player presses "Keep going" (at least 800 ms after winning): until then the game stays on screen and nothing moves on by itself, and leaving saves nothing for that step. A skip is reported at once. Both outcomes advance the story the same way. There is no result screen between the mini-game and the next step.
8. **Next chapter.** After the last step, the chapter is added to `completedChapters` and the Director starts the first step of the next chapter that has steps. After the last chapter, the save gets its ending and the Director shows the ending screen. Chapters without steps (placeholders) are skipped.

## Save points

`Director.advance` writes the save after every step: `chapterId` and `stepIndex` point at the step about to play, so the save is a position, not a moment inside a step. A step that was in progress when the player left restarts from its beginning. A full or blocked storage never stops the game. The schema is in [SAVE-FORMAT.md](SAVE-FORMAT.md).

## Continue, pause and leaving

- Continue on the Title calls `Director.begin()`, which resumes at the saved step. Its label names the saved chapter, for example "Continue: Chapter 5, The Goldilocks Zone". New game starts over and keeps settings.
- The Menu button, Escape or P pauses the running scene; Resume continues it. While a mini-game runs, the pause menu shows its mission as "Your mission: ..." (the shell passes `director.currentMission()`). Exit to title leaves the step, and progress stays at the start of that step. See [PLAYER-SHELL.md](PLAYER-SHELL.md).
- Once an ending has been found, finished chapters can be replayed from the Chapters list. A replay walks the same steps but leaves the progress fields of the save alone, then returns to the Title. Replaying the last chapter and carrying on at its fate choice ends on the Phase Transition ending (counted as found) instead.
- Unlocked bonus mini-games and the dev mini-game jump also play a single step without touching the save. The dev `startMiniGame` entry opens the chapter's first mini-game step (for ch02 that is `ch02.game`, for ch04 `ch04.barcode`, for ch08 `ch08.fossils`). Only `ch10.redshift` is bonus-only: `ch02.kitchen`, `ch04.barcode` and `ch08.fossils` are chapter steps, and `Director.playBonus` refuses a game that a step already plays.

## Where the recap quiz is

The "Chapter recap quiz" ("which chapter was this fact from?") is not part of the chapter path. It opens from the Explore hub once two chapters are finished. See [FACT-BOOK.md](FACT-BOOK.md) and [LEARN.md](LEARN.md).
