---
id: T-2038
title: Do not dim the whole planet for the corner "Early preview" label
kind: bug
status: draft
chapter: none
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1960]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal

At huge and largest text in a window at most 330 px tall, "Early preview" leaves the title's column for the bottom left corner (`TITLE_FIT_CSS`). The dimmed patch behind the title's words still runs from the name down to that line, so most of the lower planet is darkened although no words are over it. Seen at 480x270 at largest text; it did the same before T-1960.

## Acceptance

- [ ] With the label in the corner, the box handed to the planet ends at the bottom of the name. A test fails without the change.
- [ ] In other windows the patch is where it was.

## Notes / DO NOT

- Check in pictures that the label stays readable in the corner.
