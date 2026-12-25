---
id: T-1923
title: The longer win lines still cover the flag in the chapter 8 climb at large text
kind: bug
status: dropped
chapter: ch08
parent: T-1921
priority: low
size: S
model: sonnet
depends: [T-1921]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts]
---

## Goal

Left over from T-1921, unchanged from before it. On winning `ch08.game` at 640x360, the win line still covers the flag on "Nicely done, explorer!" and "Well done, star traveller!" at text size huge. At text size max it covers the flag and the hero on those two and on "That was wonderful!". No spot clear of the words, the controls and the flag was found for the line at its normal shape for that page, so it keeps its usual place.

## Acceptance

- [ ] At 640x360, text sizes huge and max, all four win lines cover neither the flag nor the hero on winning `ch08.game`, and still cover no words or usable buttons.
- [ ] The other places the line lands in `ch03.game` and `ch08.game` are no worse.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- T-1921 lets a game's art move the line but never shrink it. A smaller or wrapped shape would get clear of the flag; whether a smaller line is better than a covered flag at the largest text sizes is the choice to make here.
- DO NOT move the ledges or change any wording.

## Dropped

2026-12-24, main session: the line fades by itself, this is no worse than before T-1921, and the only cure is a smaller line for the players who asked for the largest text. Keeping the words big matters more than a flag hidden for a moment.
