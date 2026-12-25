---
id: T-1920
title: The Privacy link does not sit on the feedback panel in a small window
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1918]
files: [src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts]
---

## Goal

Seen in T-1918's screenshots. At 640x360 with Text size largest, the fixed Privacy link is drawn over the bottom right corner of the "Tell us how it went" panel, on its border and next to its last visible line.

## Acceptance

- [ ] At 640x360, 900x506, 1024x768 and 1280x720, at every text size, the Privacy link is not drawn over the open panel. Checked by before/after screenshots.
- [ ] Every button in the panel can still be reached by scrolling, and by keyboard.
- [ ] Where nothing overlapped before, the panel does not move.
- [ ] Nothing is left behind on teardown, across two restarts.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- `src/game/minigames/attemptPanel.ts` already keeps its panel off the link; follow it if it fits.
- If the fix belongs in a shared dialog helper, stop and report which file.
- DO NOT change any wording or hide the link for good.
