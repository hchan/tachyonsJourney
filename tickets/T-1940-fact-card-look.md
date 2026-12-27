---
id: T-1940
title: Fact cards look like cards
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: S
model: sonnet
depends: [T-1934]
files: [src/game/ui/FactCardView.ts, src/game/ui/FactCardView.test.ts, src/game/scenes/storyBeat.ts, src/game/scenes/storyBeat.test.ts]
---

## Goal

Fact cards are centred text on plain black, with bullets far from their words. Draw a rounded deep-blue card with a comfortable line length, the fact tag as a small labelled badge, left-aligned word list with the word in bold, and the drawn star field behind.

## Acceptance

- [ ] Lines are at most about 70 characters wide at normal text; bullets sit next to their words.
- [ ] The tag still reads as text, and never by colour alone.
- [ ] All text and the Next button stay reachable at 640x360 and 480x270 with the largest text.
- [ ] Tests that fail without the change; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
