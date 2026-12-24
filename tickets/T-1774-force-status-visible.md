---
id: T-1774
title: Force game shows its answer messages on screen
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
`ForceGame.ts` puts its status line at `left:-9999px`. The first wrong push only calls `say(...)`, so a sighted child sees nothing happen. "Yes!" and the retry words are hidden too.

- Show the status line in the normal flow of the panel, with a reserved minimum height so the buttons do not jump.
- It stays the game's one polite live region. No wording changes.
- If the visible status would repeat the question already on screen, keep the question once on screen without removing it from what screen readers hear.

## Acceptance
- Fails first: after a first wrong push, the element holding the wrong-push hint is not positioned off-screen.
- There is still exactly one live region.
- Gate green, including build. a11y-ux-reviewer and a headless screenshot after landing.
