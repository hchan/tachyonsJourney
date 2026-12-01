---
id: T-0462
title: DiscoveriesPanel UI
kind: feature
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: []
files: [src/game/ui/DiscoveriesPanel.ts, src/game/ui/DiscoveriesPanel.test.ts]
---

## Goal

Cards ordered by year, each with "The clue" and "What it told us" headings, a tag in words and a linked-facts line. Takes plain entries it defines itself. Same accessibility rules as the calendar panel (T-0460).
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first (jsdom: roles, focus, Escape, teardown)
- [ ] `corepack pnpm gate` exits 0
- [ ] code-reviewer passes
