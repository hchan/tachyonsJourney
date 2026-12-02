---
id: T-0551
title: Review fixes - label game tips in the fact book
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: normal
depends: [T-0528]
files: [src/game/ui/FactBookPanel.ts, src/game/ui/FactBookPanel.test.ts]
---

## Goal

Code review of T-0528: a game tip in the fact book looks exactly like a fact card. Add a small DOM text line "Game tip" to the tip's list item (above or beside its title, same style as other small labels in the panel). In the test, replace `a?.id as never` (about line 135) with a proper narrowing guard. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): a reached chapter's tip item contains the text "Game tip"; fact items do not.
- [ ] `corepack pnpm gate` exits 0.
