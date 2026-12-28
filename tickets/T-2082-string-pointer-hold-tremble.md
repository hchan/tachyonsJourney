---
id: T-2082
title: Tachyon holds still under a pointer held away from the string
kind: bug
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2076]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---

## Goal

Hold the mouse still above or below the string, within Tachyon's reach, and he trembles under it: steering brings him to
the edge of the 12 game px dead zone, the drift home carries him out again, and steering brings him back. Measured in
Chrome while building T-2076: his height changed direction in about 29 of 60 frames, with steering steps of up to about
5.5 game px. The same happens in the build from before T-2076, so it is older than that ticket.

## Acceptance

- [ ] A failing-first test: with a pointer held still within his reach, his height settles and stays put.
- [ ] A pointer on the string still brings him home, and the keys behave as before.

## Notes / DO NOT

- Holding him still means not drifting him home while the pointer is on him. Say in the report how that changes his
  speed.
- Do not change the steering limit, wording, hit areas or focus order.
