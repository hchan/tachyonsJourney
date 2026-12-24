---
id: T-1811
title: The Goldilocks zone text stays clear of buttons at the largest text size
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1812]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

Both games of the zone scene:

- `ch05.game`, 1280x720, as it opens: the status line ("Too cold! The water freezes. ...") runs about 5 px under the "Toward star" and "Away from star" buttons.
- `ch07.game`, 1280x720 and 1024x768, in every state: the note ("Heavy, fast things push hard. ...") is pushed up under the Menu and Hint buttons and is printed over the mission line. The sound captions ("A soft click", "A soft, gentle sigh. Try again!") cover it too.

The mission line under Menu and Hint is T-1800, not this ticket.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the status line and the note do not overlap buttons, captions or the mission line, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
