---
id: T-1877
title: The zone games keep their words clear of Keep going, and resting buttons look resting
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1857]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Found in the T-1857 leak review. After a win in `ch05.game` or `ch07.game`:

1. If the window, zoom or text size changes while Keep going is on screen, the space kept for Hint is reset. Hint is hidden by then and Keep going is never measured, so the words can run under Keep going.
2. Weaker, Stronger, Shoot and the two steering buttons do nothing after a win but still look and sound active.

## Acceptance
- [ ] `[data-keep-going]` is measured together with Hint and Menu. A test that fails without the change resizes after a win and checks that the side space is kept.
- [ ] After a win the resting buttons have `aria-disabled="true"` and a dimmed look; they keep focus and their place in the tab order. A test that fails without the change covers this.
- [ ] A restart clears the resting state: a test covers two restarts, each during a held win.
- [ ] Headless screenshots after a win at the largest text, 1280x720 and 640x360, before and after a resize.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT use the `disabled` attribute: it drops focus.
- DO NOT edit `MiniGameScene.ts` or `PauseMenu.ts`, or change any wording.
