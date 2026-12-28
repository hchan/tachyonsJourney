---
id: T-2050
title: The chapter 12 choice screen looks like part of the story
kind: task
status: ready
chapter: ch12
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---

## Goal

`story-ch12-0-choice` looks like a web form. Keep a chapter 12 space scene behind it and give each choice a small drawing.

- A calm space backdrop with soft rings of light, drawn with CSS or inline SVG, dimmed enough that the words stay easy to read.
- Each choice gets a small inline SVG that shows its idea (for example things drifting apart, squeezing together, a quiet
  cold sky, crystals spreading, an endless path). Read the choice data for the real list.
- Buttons read as inviting cards with the shared button colours.

## Acceptance

- [ ] The pictures are `aria-hidden`, take no pointer events, have no duplicate ids and are gone after shutdown.
- [ ] Accessible names, order, focus and keyboard use are exactly as before.
- [ ] Text contrast is at least 4.5:1 on the new backdrop; high contrast mode is plain black with no art behind words.
- [ ] Reduced motion shows a still picture.
- [ ] Everything still fits, or scrolls as today, at 480x270 with the largest text.
- [ ] Before and after pictures at 1280x720, 640x360 and 480x270, plus largest text and high contrast at 1280x720, opened and judged by the builder.

## Notes / DO NOT

- No new image files. No choice looks better or worse than another.
- Do not change wording, rules, hit areas, focus order or text layout. Do not loosen an assertion.
