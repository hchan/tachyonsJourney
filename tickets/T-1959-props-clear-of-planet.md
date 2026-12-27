---
id: T-1959
title: Keep story props clear of the planet backdrop
kind: bug
status: ready
chapter: all
parent: T-1933
priority: high
size: S
model: sonnet
depends: [T-1936, T-1939]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---

## Goal

In chapter 6 the black hole prop sits right over the planet in the backdrop, so the two read as one dark lump, and Garry overlaps the planet's lower-left edge. Chapters 7 and 8 use the same backdrop. In chapter 8 the oak tree floats in front of the planet, and the acorn hangs high in the sky although its slot is `ground`. Place props, cast and the backdrop planet so each reads as its own thing.

## Acceptance

- [ ] Pictures of chapters 6, 7 and 8 before and after at 1280x720, and chapter 6 at a tall and a very wide window, opened and judged.
- [ ] No prop's outline crosses the planet's edge or sits on its disc at 1280x720; cast bodies stay clear of the dialogue box.
- [ ] A test that fails without the change, checking prop positions against the planet's place on screen for every chapter that uses the planet backdrop.
- [ ] The other chapters' layouts are unchanged, or shown to be no worse.

## Notes / DO NOT

- Seed chapters 7 to 11 with `completedChapters` as in `~/.scratch/t1937/shots.ts`, or the title screen shows instead.
- DO NOT remove a prop or change the story data.
