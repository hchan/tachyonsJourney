# Endings

Scope: the five ways the game can end, which one is the default, how the game picks one, and how each is labelled for science. Source of truth: `src/story/endings.ts`, `ENDING_IDS` and `CANONICAL_ENDING` in `src/story/types.ts`, `src/game/scenes/EndingScene.ts`. Status: all five endings are `written` in data; the data, the chapter 12 fate-choice menu and its wiring into the game flow (T-0445) and the epilogue cards exist; the link to chapter 11 is planned; phase 4 was dropped (T-0055). Open owner decisions are marked **Open**.

## The five endings

The list comes from the README TODO ("give MULTIPLE choices for Tachyon, each will determine how the Universe Ends").

| Id                 | Title                  | Text status           | Data tag  | Science row            | Tone of the current text                                       |
| ------------------ | ---------------------- | --------------------- | --------- | ---------------------- | -------------------------------------------------------------- |
| `phase-transition` | The Phase Transition   | `written` (default) | `what-if` | SN-035, SN-036, SN-037 | Tachyon follows a string to Tera; a wormhole to a new universe |
| `big-freeze`       | The Big Freeze         | `written`             | `what-if` | SN-033 (`best-idea`)   | Stars rest one by one; Tachyon remembers every friend          |
| `big-crunch`       | The Big Crunch         | `written`             | `what-if` | SN-032                 | The universe gathers together again; a fresh start             |
| `big-rip`          | The Big Rip            | `written`             | `what-if` | SN-034                 | Galaxies drift apart; Tachyon waves and keeps exploring        |
| `no-end`           | No End to the Universe | `written`             | `what-if` | none yet               | The universe keeps going, new stars and friends                |

Each ending has a title, credits-style `lines`, and a short honest `note` on the real science. All five texts are `written` (T-0411) and still await owner review.

## Default ending

`phase-transition` is the default (`CANONICAL_ENDING`): the ending when no fate choice was made, and the fallback for unknown ids. It is the end of chapter 12 ("You Found Me") in the README and closes the love story begun in chapter 1. Its note reads: "This is a what-if. Nobody knows how the universe will end. We chose this happy ending for Tachyon."

## How an ending is chosen today

1. Finishing the last step of the last chapter sets `SaveState.ending` (`next()` in `src/core/progression.ts`).
2. If no ending was set earlier, it is `CANONICAL_ENDING`.
3. `resolveEnding()` maps the save's id to data; null, undefined or unknown ids fall back to the default.
4. `EndingScene` shows the title, lines and note as DOM text (no animation), the endings found list, a collapsed panel of the other four endings (epilogue cards, `src/story/epilogueCards.ts`, `src/game/ui/EpilogueCards.ts`), and two buttons: "Try another ending" and "Back to title".

The chapter 12 fate choice sets which of the five endings is shown (T-0445).

## What exists for the choice

- `src/story/endingChoices.ts`: the chapter 12 "fate" questions (`q1`, `q2`), each option with a `what-if` teach card, and `resolveFateChoice()`. Phase Transition is first in every list and is the fallback.
- `src/core/endingPath.ts`: `pick`, the found-endings list (`addFound`, `foundSummary`) and save rewind.
- `src/game/ui/EndingChoicePanel.ts`: the DOM panel for one question. No score, no timer, no wrong answer.
- `src/game/Director.ts` (`chooseEnding`) and `EndingChoiceScene` wire the panel and the found list into chapter 12 (T-0445).

## How an ending is chosen: phases (T-0055, dropped)

| Phase | Mechanic                                                                  | Status                                                     |
| ----- | ------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 1     | Default ending                                                            | built (the fallback)                                       |
| 2     | The other four endings shown as epilogue cards on the ending screen       | built                                                      |
| 3     | A menu choice for Tachyon in chapter 12 (the fate questions)              | built; not tied to the chapter 11 tug of war yet (planned) |
| 4     | The menu replaced by a physical tug-of-war game and "heart-moment" counts | dropped with T-0055                                        |

## Rules for every ending

- Every ending is a story, so every one is tagged `what-if` and its note says so.
- Kind and calm: nothing frightening, nobody hurt, no "destroyed" or "ripped apart" (see [VOICE.md](VOICE.md)).
- No ending is a failure. A player who reaches any ending has finished the game.
- The note is honest about the science tier in [../SCIENCE-NOTES.md](../SCIENCE-NOTES.md).

## Open decisions

| Id  | Question                                                                                                                                                   | Default until decided               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| E1  | Big Freeze: data tag is `what-if` but SN-033 rates the Big Freeze `best-idea`. Keep `what-if` because the scene is story, or show `best-idea` on the note? | `what-if` (all endings are stories) |
| E2  | `no-end` has no SCIENCE-NOTES row. Add one, and what tier?                                                                                                 | No row                              |
| E3  | Phase 2 or 3 first: epilogue cards, or the player choice?                                                                                                  | Epilogue cards (T-0055 order)       |
| E4  | Should the other four endings be reachable at all for ages 9-13, or only as "what scientists wonder" cards? (see AUDIENCE A5)                              | Reachable, kind text                |
| E5  | Does Tachyon meet Tera in every ending, or only the default (Phase Transition) one?                                                                                         | Only the default (Phase Transition) |
| E6  | Is a "heart-moment" count (T-0055) a hidden score? If so it must never block any ending                                                          | Not built                           |

## Related

- [CHAPTERS.md](CHAPTERS.md): chapter 11 and 12 rows.
- [../GAME-DESIGN.md](../GAME-DESIGN.md): the core loop that leads here.
