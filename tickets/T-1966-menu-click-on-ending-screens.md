---
id: T-1966
title: The chapter 12 choice and ending screens look good and let Menu be clicked
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: high
size: M
model: sonnet
depends: [T-1961]
files: [src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts, src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts, src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/ui/EndingsFoundList.ts, src/game/ui/EndingsFoundList.test.ts]
---

## Goal
1. The same bug as T-1961, on two more screens: each has a full-window root with `z-index: 10`, added after the Menu button, so it covers the button.
2. The choice screen is a plain page of text pressed against the left edge on near-black, at one of the biggest moments of the story. Give it, and the ending screen, the look of the fact cards (T-1940) and the shared panels (T-1934).

## Evidence (headless Chrome, real mouse click at the Menu button's centre)
- Choice screen (`EndingChoiceScene`): the click opens nothing at 1280x720 with normal and largest text, and at 640x360 with largest text. Setting that root to `z-index: 9` in the page alone made the click open the pause menu at all three.
- Ending screen (`EndingScene`): the click opens nothing at 1280x720 with normal text (`elementFromPoint` returns the "The ending" section). No fix was tried there.
- Picture of the choice screen before this ticket: `~/.scratch/t1940/shots/after/ending-1280.png`.

## Acceptance
- [ ] A mouse click on Menu opens the pause menu on the choice screen and on the ending screen.
- [ ] A test for each scene that fails without the change.
- [ ] Choice screen: a centred column over a starry navy sky (`starSkyCss`), the question as the main heading, the choices as large, equal, evenly spaced buttons in a row that wraps, and the endings found as a small quiet strip that comes after the choices in what the eye reads.
- [ ] Ending screen: its 3D backdrop stays visible, and the text sits on a readable panel.
- [ ] Before and after pictures at 1280x720, and at 640x360 with the largest text: nothing cut off, nothing under Menu or Privacy, everything reachable by scrolling.
- [ ] High contrast mode keeps plain black and white edges.

## Notes / DO NOT
- DO NOT change wording, ids, roles, live regions, what gets focus, or which ending a choice leads to. If the reading order in the page changes, keep focus order the same as what is seen.
- A chosen button must be marked by more than colour (`aria-pressed` styling already does this).
- The list and panel are also used elsewhere: check every place that imports them.
- DO NOT add dependencies or image files.
