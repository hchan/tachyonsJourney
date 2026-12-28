---
id: T-2083
title: Title screen buttons cannot be pressed beside an open dialog
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-2084]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

Found while building T-2077, which covers mini-games only. On the Title screen at 1280x720, with Settings or the Fact
book open, "Continue", "Fact book", "Explore the universe", "Watch the trailer" and "Erase save" stay uncovered beside
the dialog, so a pointer reaches them. Seen with a hit test (`elementFromPoint`) in headless Chrome; the buttons were
not clicked there, so confirm what a click does first.

`shieldDialogs` (`src/game/ui/modalOpen.ts`) may be enough: call it from `TitleScene` and undo it on shutdown.

## Acceptance

- [ ] A real click beside each Title dialog changes nothing, and the focus stays in the dialog. A failing-first test.
- [ ] Every button in those dialogs still works, and the first click on a Title button works after the dialog closes.
- [ ] Nothing is left on the game box when the Title scene shuts down.

## Notes / DO NOT

- Story scenes, set pieces and the ending screen were not checked beside the Menu, apart from the story's dialogue box,
  which already ignores presses while another dialog is open (`DialogueBox.ts`).
- `docs/ACCESSIBILITY.md` is updated by T-2070. Do not edit it here: T-2065 is open on it.
- The Title and a mini-game never run together, but the undo must run before the next scene sets the attribute again.
