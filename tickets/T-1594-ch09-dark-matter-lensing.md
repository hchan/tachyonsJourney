---
id: T-1594
title: ch09 introduces dark matter (lensing and the cosmic web) before the ratio game
kind: content
chapter: ch09
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch09-dark-matter.test.ts, src/story/chapters/ch09-ch12-tips.test.ts]
---
## Goal
ch09's ratio game asks players to mix dark matter and dark energy, but the dialogue only introduces dark energy (`ch09.after.2`). The backdrop is `lensing`, yet no line explains it. Add, after `ch09.after.2` in the `ch09.after` beat (draft for owner, max 25 words each):
- `ch09.after.3` (narrator): "There is another dark mystery too. Dark matter is invisible stuff whose extra gravity holds galaxies together."
- `ch09.after.4` (narrator): "We can't see it, but its gravity bends passing light, like a giant lens. Galaxies gather along its huge threads, the cosmic web."
- `ch09.after.5` (tachyon): "One dark thing pulls, one dark thing pushes. Let's find the right mix!"
Revised plan (approved by the coordinator after review): a new beat `ch09.twist` before the game carries the old after.1 and after.2 plus hedged dark matter, lensing and cosmic web lines; `ch09.after` becomes a short outro after the games (T-0566 wants a beat after each game). Steps: einstein, facts, twist, facts [dark, lensing, web], game, force, after, facts [ratio-real]. The lensing fact is shortened, `ch09.tip.balance` is hedged ("Most scientists think ...") and its pin in `ch09-ch12-tips.test.ts` is updated.

Add two facts:
- `ch09.fact.lensing`, tag `established`, title "Bending light": "Einstein's general relativity says mass bends the path of light. Telescopes see far-off galaxies bent into arcs around galaxy clusters. The bending shows much more mass than the stars and gas there, and most scientists think the hidden mass is dark matter."
- `ch09.fact.web`, tag `best-idea`, title "The cosmic web": "On the biggest scales, galaxies line up along huge threads and sheets, with giant empty voids between them. Computer models suggest the gravity of dark matter built this web."
New test ch09-dark-matter.test.ts: dark matter is named in a line before the ratio game, with lensing and the cosmic web mentioned in the lines, and both facts exist with those tags. If another test pins ch09's line or fact count, or a doc quotes ch09 lines, STOP and report.
## Acceptance
- Fails first: the new test fails on today's ch09.
- Story-text lint green (25 words, no caps or stars).
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
