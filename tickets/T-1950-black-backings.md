---
id: T-1950
title: Match the leftover black backings to the deep-blue page
kind: task
status: ready
chapter: all
parent: T-1933
priority: low
size: M
model: sonnet
depends: [T-1934]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

T-1934 changed the page from black to `#0B0E2A`. One solid backing still paints pure black, so it can show as a black area on the new page: the title's plain star field (drawn when 3D cannot start). The Star Kitchen, force and redshift games had the same problem; T-1955, T-1957 and T-1958 deal with those.

## Acceptance

- [ ] That backing uses the page colour outside high contrast; high contrast keeps black.
- [ ] Text contrast on it stays at least 4.5:1.
- [ ] Screenshots at 640x360 with the largest text show no black strip.

## Notes / DO NOT

- Found by reading the code; these layouts were not seen on screen.
- Leave the Big Bang and the trailer black: space is meant to be dark there.
