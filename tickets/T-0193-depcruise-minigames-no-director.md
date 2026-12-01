---
id: T-0193
title: Enforce: mini-games never import the Director
kind: ci
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [.dependency-cruiser.cjs]
---
## Goal
CLAUDE.md says mini-games report through the contract, never the Director, but depcruise only checks core purity and cycles. Add a forbidden rule for src/game/minigames -> src/game/Director.ts. The code already complies.

## Acceptance
- [ ] depcruise green; a temporary import of Director in a mini-game turns it red (note in commit).
