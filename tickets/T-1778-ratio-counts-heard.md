---
id: T-1778
title: Ratio mixer announces the counts
kind: bug
status: ready
chapter: ch09-smartest-man
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1763]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Adding or removing a token changes the visible counts, but a screen reader hears nothing until Einstein's mood changes.

- Announce the new counts politely after each change, using the text already shown. If the mood line changes in the same step, both are heard.
- Prefer the existing live line. If its visible text would suffer, make the counts line itself `aria-live="polite"` with `aria-atomic="true"`.

## Acceptance
- Fails first: adding one token puts the new counts in a polite live region.
- Nothing is announced when a press changes nothing.
- Gate green, including build.
