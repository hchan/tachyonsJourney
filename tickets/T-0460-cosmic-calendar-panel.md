---
id: T-0460
title: CosmicCalendarPanel UI
kind: feature
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: []
files: [src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

A list of months with event buttons; picking one opens a detail card with the date, the real age ("about 4.6 billion years ago") and the tag in words. A "Zoom into 31 December" toggle switches to an hour-by-hour list. The panel takes plain entries it defines itself (not the data module). Keyboard only, Escape closes, focus returns to the previous element, no motion with reduced motion on.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first (jsdom: roles, focus, Tab order, teardown leaves no listeners)
- [ ] `corepack pnpm gate` exits 0
- [ ] code-reviewer passes
