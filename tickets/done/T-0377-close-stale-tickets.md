---
id: T-0377
title: "Close tickets whose work already landed"
kind: process
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [tickets/T-0044-*.md, tickets/T-0047-*.md, tickets/T-0048-*.md, tickets/T-0049-*.md, tickets/T-0050-*.md, tickets/T-0051-*.md, tickets/T-0052-*.md, tickets/T-0053-*.md, tickets/done/T-0377-close-stale-tickets.md, tickets/done/T-0130-minigames-use-shared-attempt-panel.md]
---
## Goal
T-0374 found tickets still open whose work landed: T-0044 (parts A-F landed as T-0340..T-0346), T-0047..T-0053 (every chapter has a mini-game in `src/game/scenes/minigameMap.ts`), and the "minigames use shared attempt panel" follow-up. For each, check `git log` and the code. If it is fully done, set `status: done` and add a one-line "Done by T-NNNN (sha)" note. If only part is done, leave it open and list what remains. Add any other ticket you edit to `files:` here. Do not touch CHANGELOG.md or tickets/README.md.

## Acceptance
- [ ] Every closed ticket names the landing ticket and the sha that did the work.
- [ ] `corepack pnpm tickets:lint` shows no new problems; `corepack pnpm gate` passes.
