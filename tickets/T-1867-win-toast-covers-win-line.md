---
id: T-1867
title: Keep the "You did it!" toast off the win line
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1846]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---
## Goal
Since T-1846 a won mini-game stays on screen, so players now try to read its win line while the shared "You did it!" toast (`top:32%`, about 2 seconds) sits on top of it. It clears by itself; until then the line is hard to read.

## Seen
Headless screenshots at 1280x720 and 1024x768, taken with the first (shortest) win line. The later win lines are wider and may cover more.

- Normal text: `ch05.game` and `ch07.game` (both sizes), `ch08.fossils` (1024x768, the fact line too), `ch02.kitchen` (both sizes; a second copy of the line below the grid stays readable).
- Largest text: `ch03.game` and `ch09.game` (both sizes), `ch08.fossils` (both sizes, the fact line too), `ch02.kitchen` (1280x720).

## Acceptance
- [ ] In every game above, the toast covers no line of the win message or its fact, at normal and largest text, at both sizes.
- [ ] A test that fails without the change.
- [ ] Before and after headless screenshots, looked at by the builder.
- [ ] Gate green.

## Notes / DO NOT
- One shared position rule for every game; no list of games in WinMoment.
- The toast must also stay off the Menu and Keep going buttons, the sound caption and the mission line. If no fixed spot is clear in every game, measure the win message.
- Reduced motion and the 2-second length stay as they are. DO NOT change any wording.
