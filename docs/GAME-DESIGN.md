# Game design

Scope: pillars, the core loop, chapter steps, mini-game rules and progression. Source of truth: `src/story/types.ts`, `src/core/progression.ts`, `src/core/contracts.ts`, `src/game/Director.ts`; the story itself is [../README.md](../README.md). Status: current; no open decisions.

## Platform

Desktop web browsers, with keyboard or mouse. It is not a phone game (owner, 2026-12-17 and 2026-12-24): no phone or portrait layouts, no phone testing, and no download size limits. Small windows are supported because browser zoom and large text make them. The portrait code that already landed stays, but is not extended (see [UI-SCALE.md](UI-SCALE.md)).

## Pillars

Proposed by T-0038 from the README and CLAUDE.md. **D1 (decided):** the five pillars stand as written (see Decided).

| # | Pillar | What it means in practice |
|---|---|---|
| 1 | Wonder first | Each chapter opens on a sight (Big Bang, a star's core, a black hole) before any explaining |
| 2 | Honest science | Every fact shows its tier (`established`, `best-idea`, `what-if`); the story bends physics only where labelled |
| 3 | Nobody loses for good | No game over, no lives, no score to fail; a miss offers retry and a hint, then a skip |
| 4 | A friend's story | Tachyon meets, loses and finds friends; the science rides on that feeling |
| 5 | Short and complete | A chapter fits one sitting; the whole journey ends in a kind ending |

## Core loop

1. Title: New game or Continue (`TitleScene`; Continue shows only when the save has progress).
2. The `Director` walks the chapter registry (`src/story/chapters/index.ts`) step by step.
3. Each chapter is a list of steps; each step is one scene (table below).
4. After every step the Director saves (`localStorage`; a full or blocked storage never stops play). After a won mini-game it saves only when the player presses Keep going.
5. After the last step of the last chapter the `EndingScene` shows the ending.

| Step kind | Scene | What the player does |
|---|---|---|
| `story` | `StoryScene` | Reads DOM dialogue lines; tap, Enter or Space to go on |
| `setpiece` | `WormholeScene` for the `wormhole` id, else `BigBangScene` | Watches a short scripted moment; a Skip button is always there |
| `minigame` | The chapter's mini-game scene, else `PlaceholderMiniGame` | Plays the mission; after a win, presses Keep going |
| `facts` | `ResultScene` | Reads tagged fact cards |
| `choice` | `EndingChoiceScene` | Picks a fate (chapter 12 only) |

Chapter order, ids and mini-game families are in [story/CHAPTERS.md](story/CHAPTERS.md). Story, facts and mini-game ids live in chapter data, never in scene code ([adr/0006-story-as-data.md](adr/0006-story-as-data.md)).

## Mini-game rules

The contract is [adr/0004-minigame-contract.md](adr/0004-minigame-contract.md). In short:

| Rule | Where it lives |
|---|---|
| A mini-game gets `MiniGameInit`: chapter id, spec, difficulty, reduced motion, seed | `src/story/types.ts` |
| It reports exactly one `MiniGameResult`: `won` or `skipped`, plus `failedAttempts` | `MiniGameFlow` in `src/game/minigames/MiniGameScene.ts` |
| There is no `lost` outcome | `src/story/types.ts` |
| A miss shows the spec's `hint` and lets the child retry at once | `MiniGameSpec.hint` |
| A skip is offered after 2 failed attempts | `FAILS_BEFORE_SKIP` in `src/core/contracts.ts` |
| A win stays on screen, with no timer, until the child presses "Keep going"; only then is it reported and saved. A skip is reported at once | `MiniGameFlow` in `src/game/minigames/MiniGameScene.ts` |
| Both `won` and `skipped` move the story on, once reported | `next()` in `src/core/progression.ts` |
| Randomness comes from the seed, so a run repeats in tests | `src/core/rng.ts` |

Which mini-games are built changes often: see `src/game/minigames/` and the kit tickets under T-0046. A per-game doc is [MINIGAMES.md](MINIGAMES.md).

## Progression

- Progress is keyed on stable chapter ids, never display numbers (`SaveState` in `src/story/types.ts`).
- A chapter with no steps is skipped, never a dead end. Every chapter is `approved` (owner: chapter 10 on 2026-12-17, the other 11 on 2026-12-19). Chapter 10: its story is data, and its mini-game is the Redshift Ruler (`redshift-sort`, bonus `ch10.redshift`) from [MINIGAMES.md](MINIGAMES.md). Ingrid the Infrared speaks in it; her 3D look is data in `src/three/cast/castLooks.ts`; `ChapterStage` draws every cast member as a `CastOrb` with that look (a procedural look); final AI art is `(planned)`.
- A stale save (unknown chapter id, step past the end) falls back safely (`current()` in `src/core/progression.ts`).
- The game has five endings ([story/ENDINGS.md](story/ENDINGS.md)); the chapter 12 fate choice picks one. With no choice made the ending is Phase Transition (`DEFAULT_ENDING`, the default).

## Difficulty

`MiniGameInit.difficulty` is `'gentle' | 'normal'`. `miniGameInit()` always starts a run on `'normal'`.

**D2 (decided):** the child turns on `gentle` with the shared "Try it easier" button. It is built in `src/game/minigames/attemptPanel.ts` and shown from the first miss. Pressing it calls `MiniGameScene.tryEasier` in `src/game/minigames/MiniGameScene.ts`, which sets `difficulty` to `'gentle'` for the rest of the run and retries. No parent setting and no automatic switch after a skip exist.

## Bonus games

Bonus games live in the Explore menu, each unlocked after its chapter is finished. Only `ch10.redshift` is bonus-only now: `ch02.kitchen`, `ch04.barcode` and `ch08.fossils` are steps in their chapters, and the dev `startMiniGame` entry opens a chapter's first mini-game step. The Explore menu is `src/game/ui/ExplorePanel.ts`; its bonus-games list is `src/game/ui/BonusGamesPanel.ts`. Each row is playable once its chapter is in the completed list and otherwise shows which chapter unlocks it. Both panels are DOM only. Tests sit beside them (`ExplorePanel.test.ts`, `BonusGamesPanel.test.ts`).

## Decided

| Id | Question | Decision and evidence |
|---|---|---|
| D2 | Who turns on `gentle` difficulty | The child, with "Try it easier"; `normal` otherwise (already recorded here) |
| D5 | How the ending is chosen | Multiple endings: a chapter 12 fate-choice menu (T-0445); Phase Transition is the default (`DEFAULT_ENDING` in `src/story/types.ts`; `choiceId: 'ending-fate'` at `src/story/chapters/ch12-you-found-me.ts:12`) |
| D1 | Are the five pillars right | Confirmed as written. Pillar 3 is built in code: a skip is offered after `FAILS_BEFORE_SKIP` = 2 misses (`src/core/contracts.ts:16`) and a won or skipped step both advance (`src/core/progression.ts:62`). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| D3 | Can a skipped mini-game be replayed later | Yes, by replaying its chapter from Chapter select; there is no per-game menu. Chapter select opens once an ending has been reached, and a finished chapter shows "play" (`chapterChoices` in `src/core/chapterSelect.ts:19-37`; `replayChapter` in `src/game/Director.ts:289-297`). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| D4 | Is there a reward for a win without skipping | No. Every win gets the same kind line, so a skip is never shamed (`src/game/ui/WinMoment.ts:1-7`). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |

## Related

- [AUDIENCE.md](AUDIENCE.md): who the game is for.
- [ACCESSIBILITY.md](ACCESSIBILITY.md): motion, text and flash rules.
- [story/VOICE.md](story/VOICE.md): how lines are written.
