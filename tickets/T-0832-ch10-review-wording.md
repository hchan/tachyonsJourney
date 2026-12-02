---
id: T-0832
title: ch10 wording fixes from science and tone review (draft for owner)
kind: content
status: ready
chapter: ch10
parent: T-0812
priority: high
size: S
model: sonnet
depends: [T-0816]
files: [src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch10-the-runaway-galaxies.test.ts]
---
## Goal
Apply the science-fact-checker and dialogue-tone-editor findings on T-0816 (2026-12-01). Find each line by its id or current text; replace the text exactly. Tags stay as they are. All text stays draft for owner.
Must (science):
- fact `redshift` last sentence -> "The further the galaxy, the bigger its redshift usually is."
- fact `rate` body -> "For every 3.3 million light-years further away, a galaxy moves away about 70 kilometres per second faster. Different methods give slightly different answers, so scientists are still checking."
- fact `story-light` body -> "Ingrid is made up for this story. Real light cannot talk. Tachyon is a what-if too: nothing we know of travels faster than light."
- intro line 5 (ingrid) -> "It's light with waves just longer than red, too long for eyes to see. I set off as yellow light from a galaxy far away."
- tip `ch10.tip.ruler` body -> "Astronomers cannot walk to a far galaxy with a tape measure. Once Hubble and Lemaître's rule was known, they could measure how far its light has stretched instead."
Should (tone):
- intro line 6 (ingrid) -> "Space stretched while I travelled. Long trip. I'm still a bit ... stretched out."
- intro line 7 (tachyon) -> "Ooh ... so far-away light gets redder. The far galaxies must be running away!"
- ruler line 2 (ingrid) -> "Each galaxy glows with hydrogen, the simplest stuff in the universe. Watch how far its bright line slides towards red."
- ruler line 4 (ingrid) -> "Usually. Close neighbours wobble a bit. Far away, the rule works nicely."
- afterglow line 3 (ingrid) -> "It has travelled about 13.8 billion years. Now it's stretched all the way to microwaves, waves far longer than red."
- afterglow line 6 (ingrid) -> "That's a big question. Some very clever people are about to find out ... and the answer is a surprise."
- `ch10.redshift` hint -> "Start with the line that has slid least towards red. You can try again as often as you like."
## Acceptance
- [ ] A ch10 test asserting the `redshift` fact contains "its redshift" fails first.
- [ ] The story lint test passes with no new KNOWN entries. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Change no ids, steps, tags or other lines. If a line breaks the lint, make the smallest change and report it.
