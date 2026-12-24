---
id: T-1767
title: Ending screen says someone is still searching, and opens at the top
kind: feature
status: done
chapter: ch12-you-found-me
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts, src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
Four of the five fates end chapter 12 straight away, so a child who picks one misses the string game and the reunion, and nothing tells them it exists.

- When `phase-transition` is neither the ending shown nor in the endings found, the ending screen shows one extra line of DOM text: "Someone is still searching for Tachyon. Try another ending to find out who!"
- Put the wording in `ENDING_TEXT`. Place the line just before the buttons. Focus does not move.
- `found` is already read from `data.found` or the Director's save in `create()`; use the same source.
- The column uses `justifyContent: 'center'` with `overflowY: 'auto'`, so tall content is cut off above the top and cannot be scrolled to. Use `'safe center'`, as `TitleScene.ts` does.
- Opening the screen focuses a button at the bottom, which scrolls the story away. Focus with `{ preventScroll: true }` on open, so the screen starts at its title.

## Acceptance
- Fails first: the root uses `safe center`, and the opening focus passes `preventScroll: true`.
- Fails first: the line shows for `big-freeze` when `phase-transition` is not found.
- It is absent when `phase-transition` is found, and on the `phase-transition` ending itself.
- Gate green, including build. a11y-ux-reviewer and dialogue-tone-editor review it.
