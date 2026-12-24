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
- Every mini-game keeps exactly one polite live region (`a11y.contract.test.ts`), so do not add another. Use the existing one; if its visible text would suffer, put a visually hidden line for the counts inside it.

## Acceptance
- Fails first: adding one token puts the new counts in the game's one polite live region; the a11y contract test stays green and unedited.
- Nothing is announced when a press changes nothing.
- Gate green, including build.
