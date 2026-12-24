---
id: T-1848
title: Hint button stays off the words at Text size largest in small windows
kind: bug
status: dropped
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1841]
---
## Goal
Seen in headless screenshots while building T-1832. With Text size largest in a 640x360 window, the
mini-game Hint button covers words in several games: `ch01.spin`, `ch01.game`, `ch02.game`,
`ch04.barcode` (the "700" label), `ch04.game` (a particle button), `ch06.game`, `ch09.force`,
`ch09.game`, `ch11.game` and `ch12.game`. Some do it at 900x506 too. It happened before T-1832 as
well. After Hint is opened, `ch05.game`, `ch07.game` and `ch08.fossils` also have words under the
button at 640x360.

T-1841 is about the game picture, not words.

## Acceptance
- [ ] Screenshots at 640x360 and 900x506, Text size largest: no words or controls under the Hint
  button, before and after it is opened.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- List `files:` before marking this ready. Layouts in windows 1024px wide and up must not change.

Dropped 2026-12-24: T-1841 now moves the button, and T-1856 checks every game and files a ticket for each one that still fails.
