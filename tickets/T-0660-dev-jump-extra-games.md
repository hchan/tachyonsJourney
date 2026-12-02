---
id: T-0660
title: Dev jump reaches extra and bonus mini-games by id
kind: feature
status: ready
chapter: all
parent: T-0448
priority: high
size: S
model: sonnet
depends: []
files: [src/game/devJump.ts, src/game/devJump.test.ts, src/main.ts]
---
## Goal
`parseMiniGameJump` (src/game/devJump.ts) accepts only `?minigame=chNN`. Also accept a full id such as `ch02.kitchen` or `ch01.spin`. Look it up in `miniGame`, then `extraMiniGames`, then in `MINIGAME_SCENES`. If the id is in the map but not in any chapter's data (the bonus games until T-0456), return a preview spec built in devJump.ts with plain neutral text. That lets the owner try the bonus games before deciding where they go. Read src/main.ts around line 93 to see how the spec reaches the scene. Only touch main.ts if the spec cannot pass through as it is.
## Acceptance
- [ ] A test fails first: `?minigame=ch02.kitchen` returns SceneKey.Kitchen and a spec, `?minigame=ch01.spin` returns the spin spec, and an unknown id returns null.
- [ ] `chNN` works as before.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files. Do not add chapter data.
