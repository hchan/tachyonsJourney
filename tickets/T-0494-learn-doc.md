---
id: T-0494
title: Add docs/LEARN.md and index it
kind: docs
status: draft
chapter: all
parent: T-0458
size: S
model: sonnet
priority: low
depends: [T-0464]
files: [docs/LEARN.md, docs/README.md]
---

## Goal

T-0464 listed `docs/LEARN.md` but the file did not exist, and a new doc must be linked from `docs/README.md` (a test in `tools/ci/docs-links.test.ts` enforces it), which T-0464 may not edit. Create `docs/LEARN.md` with the text below, add one row to the `docs/README.md` index, and check every claim against `src/game/ui/ExplorePanel.ts` and `src/game/scenes/TitleScene.ts`. Then run `corepack pnpm gate`.

## Draft text

## Learn: the Explore hub

Scope: the places where the player can read and look things up outside the story. Source of truth: `src/game/ui/` and `src/story/`. Status: current for what is listed; planned items are marked `(planned)`.

## How the player gets there

The Title screen has an "Explore the universe" button, after "Fact book". It opens the hub (`openExplorePanel`, `src/game/ui/ExplorePanel.ts`), a labelled `aria-modal` dialog with three buttons and Close. Nothing there can be lost or failed, so there is no game over and nothing is locked: the calendar and discoveries are open from the start, and so is the Word book (the owner may revise this).

| Button              | Panel                    | Data                                                                              | Tasks          |
| ------------------- | ------------------------ | --------------------------------------------------------------------------------- | -------------- |
| The cosmic calendar | `CosmicCalendarPanel.ts` | `src/story/cosmicCalendar.ts` with `toCalendar` from `src/core/cosmicCalendar.ts` | T-0459, T-0460 |
| How do we know?     | `DiscoveriesPanel.ts`    | `src/story/discoveries.ts`, linked fact names from the chapter facts              | T-0461, T-0462 |
| Word book           | `WordBookPanel.ts`       | `src/story/glossary.ts`                                                           | T-0463         |

The Fact book stays its own Title button (`FactBookPanel.ts`); it is not part of the hub.

## How it behaves

- Text is DOM text. Every control is a real `<button type="button">`. Ids come from a module counter, so two panels never clash.
- No motion at all, so system and in-game reduced motion are both honoured.
- Focus lands on the content (`tabindex="-1"`), not on a button. Escape closes, Tab stays inside, and focus returns to the opener.
- While a panel is open the hub steps out of the page and drops its keyboard listener, so only one dialog is ever open. Closing the panel puts the hub back and focuses its content.
- `close()` can be called twice; it removes every listener and node and closes a panel that is open. A close before a panel has loaded opens nothing.
- If a panel fails to load, the hub shows "Could not open that. Please try again." in a `role="status"` line and stays usable.

## Loading

TitleScene does not import the hub. `openExploreLazy` calls `import('../ui/ExplorePanel')` on the first click, and the hub calls `import()` for the chosen panel and its data on its own click. Until then none of this code runs. See [BUNDLE-SIZE.md](BUNDLE-SIZE.md) for the size.

## Science

The calendar and discoveries rows are SN-041 and SN-042 in [SCIENCE-NOTES.md](SCIENCE-NOTES.md). Every entry carries a tier shown in words.
