# Audience

Scope: who Tachyon's Journey is for, what they can read and do, and how the game keeps them safe. Source of truth: the owner (ages 9-13 in [../CLAUDE.md](../CLAUDE.md)) and `.claude/rules/content-science.md`. Status: current; no open decisions; the safety rules are current.

## Who

| Item | Current answer | Status |
|---|---|---|
| Age | 9 to 13 | current (CLAUDE.md) |
| Reads alone? | Yes, short DOM lines; the optional `spoken` field on a story line carries read-aloud text (T-0062) | current |
| Played where | Web browser first, desktop and tablet | current (CLAUDE.md) |
| Played with whom | Alone, or with a parent or teacher nearby | A1 (decided): alone |
| Session length | One chapter per sitting | A2 (decided): a guide of 10 to 15 minutes, not enforced |
| Language | English only; line ids are stable for later translation | current (`StoryLine.id`) |

## What they know already (assumed)

| Assumed | Not assumed |
|---|---|
| Stars, planets, the Sun, Earth, dinosaurs | Photons, wavelengths, fusion |
| "Big" numbers like a million | A billion or a centillion as a felt size |
| Light is fast | Nothing goes faster than light (the game teaches it, SN-015) |
| Hot and cold, ice and water | Phase transitions, dark matter, dark energy |

**A3 (decided):** no younger mode (see Decided).

## Reading level

Rules for writers are in [story/VOICE.md](story/VOICE.md). The audience side:

- Lines are short. A reader at 9 should not need a dictionary; new words are explained once, in the line or the next fact card.
- Numbers carry units and honest rounding ("about 13.8 billion years"), as in the content-science rule.
- Text size can be raised: `Settings.textSize` is `normal`, `large`, `huge` or `max` (label "Biggest (200 %)", `src/story/types.ts`). The Settings panel sets it.

## Safety (current)

These come from CLAUDE.md and are not open.

| Rule | Where it shows |
|---|---|
| Nobody loses for good; no game over | `MiniGameResult` has no `lost` ([GAME-DESIGN.md](GAME-DESIGN.md)) |
| A miss gets a kind hint, never shame | `MiniGameSpec.hint`; checked by the `dialogue-tone-editor` agent and by tests. `src/story/chapters/hints.test.ts` checks a hint is non-blank, differs from `howToPlay`, has at most 30 words and has a "try again" cue; it does not check for shame words. `src/story/miniGameCopy.test.ts` checks the shaming words in a hint (and non-blank, not `howToPlay`, length). `src/story/kindCopy.test.ts` checks them in win lines, endings and other story text |
| No analytics, trackers, accounts or runtime network calls | No such code in `src/`; save is local only (`localStorage`) |
| No personal data asked for | No name, age or account field exists |
| Nothing gory or frightening | content-science rule; endings use soft words (`src/story/endings.ts`) |
| Flashes at most 3 per second, no large saturated red | [ACCESSIBILITY.md](ACCESSIBILITY.md) |
| What-if science is labelled as what-if | Fact tags; [SCIENCE-NOTES.md](SCIENCE-NOTES.md) |

## Sensitive story moments

The README has a few moments that need a careful touch for this age. They are listed so the owner can decide how far to soften them.

| Moment | Chapter | Current handling | Open |
|---|---|---|---|
| Girl Tachyon is lost in the Big Bang | ch01, ch02 | Sad, not scary; she returns in ch12 | none |
| Garry gives his energy to plants | ch06 | Told as "a transformation in a circle of life", not a death | **A4 (decided):** the word "sacrifice" stays out (lint guard: `HARSH_WORDS` in `src/core/kindWords.ts`, applied by the `harsh` rule in `src/story/story-text-lint.test.ts`, T-1669) |
| Extinction of the dinosaurs | ch08 | Facts only, no images of harm | none |
| The universe may end | ch11, ch12 | Every ending is `what-if` and kind ([story/ENDINGS.md](story/ENDINGS.md)) | **A5 (decided):** yes, softly worded and only when the child chooses |
| Romance (Girl Tachyon, "blush") | ch01, ch12 | Gentle friendship-and-hand-holding tone | **A6 (decided):** keep the gentle, childlike crush framing |

## Testing with children

A kid playtest script is in [PLAYTEST.md](PLAYTEST.md). The feedback panel (three faces, "This was confusing", an export code) is built (`src/game/ui/FeedbackPanel.ts`) and is reached from the Pause menu: `src/game/shell.ts` passes `feedback` to `mountPauseMenu`, which then adds a "Feedback" button (`src/game/ui/PauseMenu.ts`). The feedback button must not send data over the network (no runtime network calls).

## Decided

| Id | Question | Decision and evidence |
|---|---|---|
| A1 | Solo play or with a parent | Made for a child playing alone. There is no parent gate. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| A2 | Length of one chapter | A guide of 10 to 15 minutes per chapter, not enforced (the playtest script uses the same span, `docs/PLAYTEST.md:136`). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| A3 | A younger mode for ages 7-8 | No. "Try it easier" (`src/game/minigames/attemptPanel.ts:59`) and the text sizes help younger readers. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| A4 | Ch06 wording for Garry's change | Keep "sacrifice" and other harsh words out of story text. A lint guard exists: `HARSH_WORDS` in `src/core/kindWords.ts`, applied by the `harsh` rule in `src/story/story-text-lint.test.ts` (T-1669). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| A5 | Are darker endings shown | Yes: all five endings are reachable, softly worded, and only when the child chooses (`src/story/endingChoices.ts:51-98`, T-0445). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| A6 | Romance or friendship framing | Keep the approved gentle, childlike crush framing (`src/story/chapters/ch01-she-said-yes.ts:50`, `src/story/chapters/ch12-you-found-me.ts:156-161`); the owner approved this text on 2026-12-19 (T-1663). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
