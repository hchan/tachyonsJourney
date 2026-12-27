---
id: T-1960
title: Let the title screen tell the planet where its words are
kind: task
status: draft
chapter: none
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1936]
files: [src/game/scenes/TitleScene.ts, src/three/stages/PlanetStage.ts, src/three/stages/PlanetStage.test.ts]
---

## Goal

`PlanetStage` dims the planet behind the title and the "Early preview" line so they stay readable. It finds them by looking up `section[aria-label="Title"] h1` and the element after it each frame. If `TitleScene` changes that markup, the dimmed patch stops following the words and nothing fails. Have `TitleScene` hand the stage the words' box (or the two elements) instead.

## Acceptance

- [ ] `PlanetStage` has no selector for the title screen's markup.
- [ ] A test that fails if the title screen stops giving the stage the words.
- [ ] The title stays readable at normal and largest text, with and without a saved game.

## Notes / DO NOT

- Keep the look of the dimmed patch as it is.
