---
id: T-0922
title: AUDIENCE.md describes the Pause menu feedback button as built
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/AUDIENCE.md]
---
## Goal
docs/AUDIENCE.md:63 says the Feedback panel is reached from Pause "once the shell wires it (planned)". `src/game/shell.ts:108` already passes `feedback` to `mountPauseMenu`. Check that, then describe it as built.
## Acceptance
- [ ] `grep -n "once the shell wires" docs/AUDIENCE.md` prints nothing; `corepack pnpm docs:planned` exits 0.
- [ ] `corepack pnpm gate` exits 0.
