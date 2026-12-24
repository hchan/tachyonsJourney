---
id: T-1787
title: The ending screen does not jump focus to the journey card
kind: fix
status: ready
chapter: ch12-you-found-me
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
From the review of T-1767. The journey card takes focus when it loads. The screen now starts scrolled to the top, so on a tall or zoomed ending the focused Close journey button can be out of sight, and Enter closes a card the child never saw.

- Do not focus the journey card when it loads. Focus stays on Try another. Closing the card still returns focus there.
- Give Try another an `aria-describedby` pointing at the "friend" line T-1767 added, so someone moving by Tab hears it. Leave it off when that line is not shown.

## Acceptance
- Fails first: after the journey card mounts, focus is still on Try another.
- Fails first: Try another is described by the friend line when it shows.
- Reopening the ending leaves no duplicate id.
- Gate green, including build.
