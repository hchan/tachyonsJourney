---
id: T-1442
title: PauseMenu ignores repeated Escape and Enter so a held key cannot flicker it
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts]
---
## Goal
The document keydown handler never checks `e.repeat`. Holding Escape opens the menu and the next repeat closes it (onPause/onResume flicker). Opening with Enter on the Menu button moves focus to Resume, and a repeated Enter then clicks Resume. Ignore events with `repeat: true` for the open/close keys, and call `preventDefault` on a repeated Enter or Space on the focused button as FatalMessage does. A new real press after keyup still works. Decision (you decide): repeats are ignored completely.
Fails first: Escape, then Escape with `{repeat: true}` twice, keeps `isOpen()` true with onPause 1 and onResume 0; a repeated Enter keydown on the focused Resume button is default-prevented.
