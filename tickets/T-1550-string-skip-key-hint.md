---
id: T-1550
title: String game Skip button shows its S key
kind: code
chapter: ch12-you-found-me
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Polish audit (2026-12-19). The Skip button (StringGame.ts ~l.37, ~l.318) has aria-keyshortcuts="S" but its visible text is only "Skip the tugs". Add a visible aria-hidden "S" key span before the label, following the ForceGame.ts pattern, so it reads "S Skip the tugs". Keep the aria-label as it is.
## Acceptance
- Fails first: a test for the visible aria-hidden key span with the aria-label unchanged. The gate is green.
