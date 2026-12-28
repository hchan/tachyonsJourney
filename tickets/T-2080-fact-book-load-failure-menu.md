---
id: T-2080
title: The Menu works again if the Fact book fails to load
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts]
---

## Goal

Opening the Fact book from the Menu makes the Menu inert, then imports the panel's code (`onOpenFactBook` in
`src/game/shell.ts`). If that import fails, for example because the connection dropped, nothing makes the Menu usable
again and the player has to reload the page. `onOpenSettings`, just above it, already handles this.

## Acceptance

- [ ] A failing-first test: when the import fails, the Menu is usable again, the focus returns to the Fact book button,
      and a second press tries again.
- [ ] A failure that arrives after the Menu has closed, or after the shell is destroyed, changes nothing.
- [ ] Two quick presses open one Fact book, as before.

## Notes / DO NOT

- Follow the Settings handler. No wording changes.
- Found by the accessibility review of T-2077. Read from the code, not reproduced in a browser.
