---
id: T-0059
title: Credits screen listing asset authors and licences
kind: task
status: done
chapter: none
parent: T-0090
size: M
model: sonnet
depends: [T-0095]
files: [src/game/scenes/CreditsScene.ts, public/assets/LICENSES.md]
---
## Goal
Build the Credits screen that lists the authors and licences from `public/assets/LICENSES.md`. Removing or replacing unlicensed files is owned by T-0092, not this ticket.

## Acceptance
- [ ] The Credits screen lists every cleared row with author and licence.

## Audit note (2026-12-01)
`src/game/ui/CreditsPanel.ts` and `creditsSource.ts` read `LICENSES.md` (T-0301, T-0308, T-0346).
