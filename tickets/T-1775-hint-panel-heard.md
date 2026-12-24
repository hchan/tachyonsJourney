---
id: T-1775
title: The hint is read aloud, and Escape closes it
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/hintButton.contract.test.ts]
---
## Goal
Pressing Hint opens the panel but focus stays put and nothing is announced, so a screen-reader user never hears the hint. After a miss, focus goes to a button that does not name the hint. Escape on an open hint opens the pause menu.

- Give the hint paragraph an id that is unique per panel. The button that receives focus (Try again, Try it easier or Close) has `aria-describedby` pointing at it.
- Pressing Hint moves focus to Close, as a miss already moves focus into the panel. Closing returns focus to Hint, as now. Add no second live region: the game's status line stays the only one.
- While the hint-only panel is open, a fresh Escape closes it, calls `preventDefault()` and focuses Hint. `PauseMenu.ts` listens on `document` and skips an event with `defaultPrevented`, so listen on the panel root, where the event arrives first. Do not edit `PauseMenu.ts`.
- After a miss, Escape still opens the pause menu.

## Acceptance
- Fails first: Hint focuses Close, whose `aria-describedby` resolves to the hint text; Escape on the open hint closes it with `defaultPrevented` true.
- The listener goes on shutdown.
- Gate green, including build. a11y-ux-reviewer runs after landing.
