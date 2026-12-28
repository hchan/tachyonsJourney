---
id: T-2002
title: Fossil cards stay visible at 480x270 with the largest text
kind: bug
status: ready
chapter: ch08
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1984]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

At 480x270 (desktop browser at high zoom) with the largest story text, the two-column layout leaves the fossil cards' box only a few pixels tall: a sliver of one card shows under "Pick a fossil to start.", and scrolling to a card does not show its picture or name. It looks the same with the old emoji cards, so it was not caused by T-1984. Seen in headless screenshots.

## Acceptance

- [ ] At 480x270 with the largest text, a focused fossil card shows its name.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Desktop game: this matters because of browser zoom and large text, not phones.
