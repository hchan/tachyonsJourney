# Fact book and tag quiz

This doc covers the Fact book and its optional tag quiz. It is current; the sources of truth are `src/core/factBook.ts`, `src/core/tagQuiz.ts`, `src/game/ui/FactBookPanel.ts` and `src/game/ui/TagQuizPanel.ts`.

## What the player sees

The Fact book lists the fact cards of every finished chapter, chapter by chapter. Each card shows its title, its tag in words (Established, Best idea or What if, never colour only) and its body. If a chapter's mini-game has a `tip`, it is listed after that chapter's cards with a "Game tip" label. With no finished chapter the panel says "Finish a chapter to start filling your Fact book!".

It opens from the in-game menu (`onOpenFactBook` in `src/game/shell.ts`) and from the title screen (`src/game/scenes/TitleScene.ts`). Both build the groups with `factBook(CHAPTERS, save)`.

## Data: `src/core/factBook.ts`

Pure (no phaser, three or DOM).

- `factBook(registry, save)` returns one `FactBookChapter` (`id`, `title`, `number`, `cards`) per chapter that is in `save.completedChapters` and has at least one fact, in registry order.
- `number` is 1-based from registry order; ids stay stable (see [ARCHITECTURE.md](ARCHITECTURE.md)).
- An empty save gives `[]`.

## Panel: `src/game/ui/FactBookPanel.ts`

`openFactBookPanel(doc, host, { groups, onClose, quizSeed? })` builds a DOM dialog (`role="dialog"`, `aria-modal`). Text lives in `FACT_BOOK_TEXT`.

- The list sits in a focusable, scrollable region so keyboard users can scroll it at Huge text.
- Tab cycles between that region, the quiz button (when shown) and Close. Escape closes.
- Closing removes its listeners and DOM, calls `onClose` and returns focus to the element that had it before.
- The quiz button, "Try the fact quiz", appears only when `canQuiz(groups)` is true. The quiz code is loaded with a dynamic `import('./TagQuizPanel')` on first click, so it stays out of the entry chunk. The seed defaults to a random one unless `quizSeed` is given (tests use it).
- While the quiz is open it owns the keys; closing the book closes the quiz too.

## Quiz logic: `src/core/tagQuiz.ts`

Pure. The question is "which tag does this fact have?".

- `MIN_QUIZ_FACTS` is 3: below that many unlocked facts `canQuiz` is false and `buildTagQuiz` returns `[]`.
- `MAX_QUIZ_QUESTIONS` is 5. `buildTagQuiz(groups, seed, max?)` takes only unlocked facts, shuffles them with `mulberry32(seed)` (`src/core/rng.ts`) and returns up to `max` questions (`factId`, `title`, `body`, `answer`). The same seed gives the same questions.
- `TAG_CHOICES` is `established`, `best-idea`, `what-if`.
- `explainAnswer(answer, picked)` always explains the right tag. A right pick starts "Yes!", a wrong one "Good try! Now you know.".

## Quiz panel: `src/game/ui/TagQuizPanel.ts`

`openTagQuizPanel(doc, host, { questions, onClose })` is a DOM dialog; text lives in `TAG_QUIZ_TEXT`.

- One fact at a time with three tag buttons. The explanation appears in a polite live region (`role="status"`) without moving focus, then "Next fact" (or "Finish" on the last) appears.
- There is no score, no timer and no fail state: a wrong answer is not penalised and ends nothing. This follows [NO-GAME-OVER.md](NO-GAME-OVER.md).
- After the last question it says "All done! Come back any time to play again.".
- Tab is trapped inside the dialog, Escape closes only the quiz, and Close restores focus.

## Tests

`src/core/factBook.test.ts`, `src/core/tagQuiz.test.ts`, `src/game/ui/FactBookPanel.test.ts` and `src/game/ui/TagQuizPanel.test.ts`.

Tags and their rules: `.claude/rules/content-science.md` and [SCIENCE-NOTES.md](SCIENCE-NOTES.md).
