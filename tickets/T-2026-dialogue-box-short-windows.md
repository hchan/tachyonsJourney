---
id: T-2026
title: Dialogue box in short windows with the largest text, a cue for more words and fewer presses
kind: task
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2025]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, index.html]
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

From the T-2025 review, by reading only (not reproduced):

- Only the scrollbar and a cut-off sentence say there is more. macOS can hide scrollbars.
- After scrolling by hand, a press may move the text by only a few pixels and look as if it did nothing.
- Resizing the window or changing the text size after a press can rewrap unread words above the view.

## Decision

Try a taller cap (about 45vh) only for windows up to 500 px high with huge or largest text, and keep it only if the
characters' faces, the captions and the corner buttons stay clear in the pictures. Otherwise keep 35vh and say so.

## Acceptance

- [ ] A visible cue, hidden from screen readers, shows while words are still below the box, and goes when they are not.
- [ ] A press that shows more always moves at least about half a line, or goes on.
- [ ] After a resize or text size change no unread words are left above the view.
- [ ] A choice with pictures at 640 x 360 and 480 x 270 with the largest text, or the ticket is dropped.

## Notes / DO NOT

- Do not change any story wording or make the text smaller.
