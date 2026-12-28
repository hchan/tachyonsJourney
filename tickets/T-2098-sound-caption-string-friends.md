---
id: T-2098
title: The sound caption covers part of both string friends at 480x270 with the largest text
kind: bug
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts]
---
## Goal
T-2095 moved Tachyon and Tera in from Keep going's corner. At 480x270 with the largest text, the sound caption
("Soft string note", box 135,24 to 346,69 in CSS px) now lies over the lower inner corner of both faces
(left 130,12 to 152,33, right 328,11 to 350,32) while it shows.

## Acceptance
- [ ] Pictures of the chapter 12 string game at 480x270, largest text, with the caption showing: it covers neither face.
- [ ] The caption stays clear of Menu, Hint, Keep going and the mission words, and other sizes look as they do today.

## Notes / DO NOT

- There is no room to move the faces instead: Keep going's focus ring ends at about 128px, and above them is the
  progress line.
- `files:` is a first guess; a rule local to `StringGame.ts` may be better.
