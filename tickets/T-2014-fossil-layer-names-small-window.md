---
id: T-2014
title: Fossil layer names fit at 480x270 with the largest text
kind: bug
status: draft
chapter: ch08
parent: none
priority: low
size: S
model: sonnet
depends: [T-2002]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

At 480x270 with the largest story text the rock layers' column is about 100px high. A layer button with a fossil in it ("Layer 1, bottom: Trilobite") or with its age after the win is taller than that, so it is never seen whole and its focus ring is cut off. It was the same before T-2002 (the column was 94px then). Seen in headless screenshots.

## Acceptance

- [ ] At 480x270 with the largest text, a focused rock layer shows its whole name.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Desktop game: this matters because of browser zoom and large text, not phones.
- Keep the text size the player chose and buttons at least 44px.
