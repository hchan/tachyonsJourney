---
id: T-0131
title: Hide the Menu button while the Title scene is active (also at boot)
kind: bug
status: review
chapter: none
parent: T-0070
size: S
model: sonnet
depends: [T-0078]
files: [src/game/shell.ts, src/game/shell.test.ts]
---
## Goal
A real-browser screenshot of the built game (headless Chrome, 2026-11-30) shows the Menu button top right over the Title. The shell is created before the Title scene starts, so its "hide while Title is active" check misses the first Title create. Fix it so the button starts hidden and the Title create/shutdown events (or the scene manager's running state) keep it right, including when Title is shown again after Exit to title.

## Acceptance
- [ ] `shell.test.ts` case, failing before: shell created, then Title `create` fires -> Menu hidden; Title `shutdown` -> shown; Title `create` again -> hidden.
- [ ] `corepack pnpm gate` exit 0.
- [ ] Human check: `corepack pnpm dev`, Title shows no Menu button.

## Notes / DO NOT
- Do not start or stop scenes from the shell.
