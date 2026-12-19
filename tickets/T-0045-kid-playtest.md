---
id: T-0045
title: Kid playtest and a simple feedback button
kind: task
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0014, T-0227]
files: [src/game/ui/FeedbackButton.ts]
---
## Goal
Watch kids play the fusion game; add a local three-face rating and a "this was confusing" button that stores locally (no network) and exports a short code.

## Acceptance
- [ ] Playtest notes recorded in this ticket.

## Notes
- 2026-12-18: owner promoted it. The code part already exists: src/core/feedback.ts (local three-face rating, "this was confusing", export code) and src/game/ui/FeedbackPanel.ts; the kid playtest script is in docs/PLAYTEST.md. What is left is the owner's: run the playtest with kids and paste the notes (or the feedback export code) here. No builder work.
