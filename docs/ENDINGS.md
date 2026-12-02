# Choose your ending

Scope: how the player picks how the universe ends in chapter 12, the five endings, what the save remembers, and the rewind that lets them try another. Source of truth: `src/story/endingChoices.ts`, `src/story/endings.ts`, `src/game/scenes/EndingChoiceScene.ts`, `src/game/scenes/EndingScene.ts`, `src/game/Director.ts` and `src/core/save.ts`. Story intent for each ending lives in [story/ENDINGS.md](story/ENDINGS.md). Status: current; nothing in this page is planned.

## The two questions

Chapter 12 (`src/story/chapters/ch12-*.ts`) starts with a `choice` step (`ending-fate`). `EndingChoiceScene` shows one question at a time with `EndingChoicePanel`. The player picks an answer, reads a teach card for it (tagged `best-idea` or `what-if`), then presses Continue. There is no timer, no score and no wrong answer.

| Question                                       | Answer                                                   | Leads to                                                         |
| ---------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| q1: what does dark energy do next?             | Stays the same                                           | question q2                                                      |
|                                                | Grows stronger                                           | The Big Rip                                                      |
|                                                | Fades away, and gravity wins                             | The Big Crunch                                                   |
| q2: the universe is cold and quiet, what next? | It changes into something new, like water turning to ice | on with the chapter 12 story, which ends in the Phase Transition |
|                                                | It stays calm and quiet                                  | The Big Freeze                                                   |
|                                                | New stars keep being born forever                        | No End to the Universe                                           |

The data is in `FATE_QUESTIONS`. Phase Transition is first in every option list, and a missing or unknown choice resolves to it (`resolveFateChoice`). If the panel code cannot load, the scene carries on with the story instead of sticking.

## The five endings

`ENDINGS` in `src/story/endings.ts` holds all five, in `ENDING_IDS` order:

| Id                 | Title                  | How to reach it                                                              |
| ------------------ | ---------------------- | ---------------------------------------------------------------------------- |
| `big-freeze`       | The Big Freeze         | q1 Stays the same, then q2 calm                                              |
| `big-crunch`       | The Big Crunch         | q1 Fades away                                                                |
| `big-rip`          | The Big Rip            | q1 Grows stronger                                                            |
| `phase-transition` | The Phase Transition   | q1 Stays the same, then q2 change; the canonical ending (`CANONICAL_ENDING`) |
| `no-end`           | No End to the Universe | q1 Stays the same, then q2 forever                                           |

Every ending is a short, kind epilogue, tagged `what-if`, with a note on the real science. `EndingScene` shows it as static DOM text (no animation), with the endings found list and two buttons: "Try another ending" and "Back to title".

## Epilogue cards

Below the endings found list, `EndingScene` loads `EpilogueCards` (`src/game/ui/EpilogueCards.ts`) on demand. It is a collapsed `details` panel headed "Other ways the universe might end". `epilogueCards()` in `src/story/epilogueCards.ts` builds one card for each of the other four endings, in `ENDING_IDS` order, leaving out the one on screen. A card shows the title, the science tag, the note and "Found" or "Not found yet". The story lines are left out so nothing is spoiled. It is all DOM text and nothing animates. If the panel code cannot load, the ending screen works without it.

## Save v2 and endings found

`SAVE_VERSION` is 2. The save keeps `ending` (the current one) and `endingsFound`, every ending seen, always in `ENDING_IDS` order with no duplicates and no unknown ids (`sanitiseFound`, `addFound` in `src/core/endingPath.ts`).

- A v0 or v1 save migrates in `src/core/save.ts`: its one `ending` becomes the found list, or an empty list.
- An unfinished v1 save in chapter 12 restarts at step 0, the fate choice.
- Choosing an ending in the story sets `ending`, completes the chapter and adds to `endingsFound` (`Director.chooseEnding`). Choosing one while replaying a chapter only adds to `endingsFound` and leaves progress alone.
- Chapter select opens once `ending` is set or `endingsFound` is not empty (`chapterSelectUnlocked`, `src/core/chapterSelect.ts`).

## The rewind

"Try another ending" calls `Director.tryAnotherEnding()`. It works only while the ending screen is showing. It finds the chapter's `choice` step, rewinds the save to it with `ending` cleared (`rewindTo`), keeps progress and `endingsFound`, saves, and shows the fate choice again. If no chapter has a choice step it returns false and the screen says "There is no other ending to try yet." Nobody is ever stuck: Back to title is always there.

## Related

- [story/ENDINGS.md](story/ENDINGS.md): the story brief for each ending.
- [ACCESSIBILITY.md](ACCESSIBILITY.md): panel and keyboard rows for the choice and ending screens.
- [NO-GAME-OVER.md](NO-GAME-OVER.md): why no answer is wrong.
