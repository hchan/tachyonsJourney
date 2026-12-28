---
id: T-new
title: In short windows with the largest text, most story lines do not fit the dialogue box
kind: task
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2025]
---

## Goal

Decide whether the story dialogue box should be taller (or tighter) in short windows with the largest text. T-2025 made
a press show hidden words before it moves on, so nothing is skipped, but it did not change the box.

Measured in headless Chrome while building T-2025, with all 174 story lines:

- 640 x 360, largest text: 30 lines need one extra press. Many of the others that wrap to the full box lose the bottom
  3 px of the last line (the tails of g, p and y).
- 480 x 270, largest text: 144 lines need extra presses, up to 4 for one line.
- 1280 x 720, normal text: every line fits.

The cap is `max-height: 35vh` for windows up to 500 px high (`index.html`), and the padding grows with the text size.

## Acceptance

- [ ] A choice with pictures at 640 x 360 and 480 x 270 with the largest text, or the ticket is dropped.

## Notes / DO NOT

- Do not change any story wording or make the text smaller.
