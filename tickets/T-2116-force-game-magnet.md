---
id: T-2116
title: The force game shows the magnet it talks about
kind: art
status: ready
chapter: ch09
parent: T-1933
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

The chapter 9 force game says "Find which way the magnet pushes the wire" and "Look at the wire and the magnet", but the
picture has only field arrows and a wire. Draw the magnet: two soft, round-cornered pole pieces, one on each side of the
field, with the field running from the north pole to the south pole.

## Acceptance

- [ ] Field in the screen plane (up, down, left, right): a pole piece at each end of the field marks, north where the
      arrows start and south where they end. A test pins this for all four directions.
- [ ] Field into or out of the screen: the poles are in front of and behind the picture. Draw one large faint pole face
      behind the marks (north for out of the screen, south for into it), or nothing if it makes the marks harder to read.
- [ ] The two poles differ by more than colour (shape or a mark), use no large saturated red, and follow the style bible.
- [ ] High contrast: outlines only, still told apart.
- [ ] The poles never touch the mission line, Hint, Menu, the words or the wire at 1280x720, 640x360, 480x270 or with the
      largest text. Where there is no room they shrink with the picture or are left out.
- [ ] Still art is baked through `stillArt.ts` and repainted only when the question changes.
- [ ] Before and after pictures: one of each field direction at 1280x720, plus the small sizes and high contrast.

## Notes / DO NOT

- No canvas text, so no drawn "N" or "S". No changed wording, layout of the words, questions or answers.
- Turned shapes are painted already turned (T-1981). The game world is always 1280x720.
- `science-fact-checker` looks at the pictures' direction (north to south) before landing.
