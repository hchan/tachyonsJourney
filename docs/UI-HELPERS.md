# UI helpers

Covers the small helpers in `src/game/ui/` that panels and scenes share: `focusCycle.ts`, `FatalMessage.ts`, `speakers.ts`, `stageFrame.ts` and `creditsSource.ts`. Source of truth: those files. Status: current. See also [ACCESSIBILITY.md](ACCESSIBILITY.md).

## At a glance

| File               | Purpose                                      | Exports                                                                                                                   |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `focusCycle.ts`    | Tab trap: which element gets focus next      | `nextFocusIndex`                                                                                                          |
| `FatalMessage.ts`  | Calm DOM message for a boot failure or crash | `showFatalMessage`, `FatalOptions`, `FatalHandle`                                                                         |
| `speakers.ts`      | Speaker id to display name                   | `speakerName`                                                                                                             |
| `stageFrame.ts`    | DOM frame that tracks the Phaser canvas box  | `createStageFrame`, `STAGE_FRAME_CLASS`, `StageFrame`, `FrameElement`, `FrameCanvas`, `FrameDoc`, `Emitter`, `WindowLike` |
| `creditsSource.ts` | Licence rows for the credits panel           | `creditsRows`                                                                                                             |

## focusCycle.ts

`nextFocusIndex(order, active, shift)` returns the index to focus next in a Tab trap. It wraps at both ends. Focus outside the list enters at the first element (Tab) or the last (Shift+Tab). An empty list returns -1. It is pure: it takes the list and never touches the DOM.

Users: the modal panels `DiscoveriesPanel`, `FactBookPanel`, `WordBookPanel`, `FriendsPanel`, `CosmicCalendarPanel`, `TagQuizPanel`, `RecapQuizPanel`, `ExplorePanel` and `BonusGamesPanel`. Each calls it from its own keydown handler. Teardown: none, it holds no state; the panel removes its own keydown listener.

## FatalMessage.ts

`showFatalMessage(doc, host, { reload })` appends a `role="alert"` block to `host`: a title, a short body, a "Try again" button (at least 2.75rem hit area, focused on show) and a hint to try another browser. It uses no red, no motion and no network. `reload` is injected so tests do not navigate.

- Once per host: a second call returns the same `FatalHandle` (`{ root }`) and changes nothing, unless the old root was detached, in which case a fresh message is built.
- Users: `src/game/bootGuard.ts`, which calls it when boot fails.
- Teardown: none. The message lives until the page reloads; its only listener is on its own button.

## speakers.ts

`speakerName(id)` returns the name to show for a speaker id, or `null` for `narrator` (no label). Known ids (tachyon, girl-tachyon, harry, helen, harry-and-helen, garry, ingrid, tera) map to a fixed name; unknown ids are title-cased from their words. The cast is described in [story/CAST.md](story/CAST.md).

Users: `DialogueBox`, `FriendsPanel` and `minigames/string/beads.ts`. Teardown: none, pure.

## stageFrame.ts

`createStageFrame(doc, canvas, scale, win, onSync?)` creates a `div.stage-frame` (class `STAGE_FRAME_CLASS`, attribute `data-stage-frame`) in the canvas's parent, or in `doc.body` if it has none. The parent must be positioned, since the frame is `position:absolute`. The frame ignores the pointer so the canvas keeps input; children that need clicks set `pointer-events:auto`. It is a class, not an id, because two scenes may briefly overlap.

- Sync: re-measures the canvas rect relative to the parent and moves the frame onto it. It runs on the Phaser scale `resize` and `orientationchange` events and on window `resize`. It skips a zero-size canvas, then calls `onSync(el)`.
- Returns `StageFrame`: `el`, `sync()` and `destroy()`.
- The structural types (`FrameElement`, `FrameCanvas`, `FrameDoc`, `Emitter`, `WindowLike`) let tests pass fakes.
- Users: `MiniGameScene` (one frame per mini-game) and `uiRoot.ts` (the overlay root, see [UI-SCALE.md](UI-SCALE.md)).
- Teardown: `destroy()` removes all three listeners and the node, and is safe to call twice. The owner must call it on scene shutdown.

## creditsSource.ts

`creditsRows(md?)` parses `public/assets/LICENSES.md` into `LicenceRow[]` with `parseLicences` from `src/core/licences`. The file is imported with `?raw` at build time, so the game makes no network request at runtime. The optional `md` argument lets tests pass their own text.

Users: `TitleScene`, which loads it with `CreditsPanel` by dynamic `import()` when credits open, so the licence text stays out of the first chunk. Teardown: none, pure.

## Tests

Each file has a sibling `*.test.ts` in `src/game/ui/`. Run one with `corepack pnpm exec vitest run src/game/ui/<file>.test.ts`.
