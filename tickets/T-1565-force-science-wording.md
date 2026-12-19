---
id: T-1565
title: Magnetic field entry says push and pull, Force hint says fingers at right angles
kind: content
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/glossary.ts, docs/GLOSSARY.md, src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
Science review of T-1556 and T-1558 (2026-12-19, recommended wording, owner may veto).
- glossary.ts ~l.297 and GLOSSARY.md l.84: a magnet pushes as well as pulls. New: "The invisible push and pull around a magnet. Outside the magnet, it points from N to S."
- ForceGame.ts WRONG_HINT (~l.62): the left-hand rule only works with the three fingers at right angles; keep it at 30 words or fewer. New: "Not quite. Make a corner with three fingers of your left hand: pointer for the field, N to S, middle for the current, thumb for the push."
## Acceptance
- Fails first: the ForceGame test pins the new hint, and a glossary assertion pins the new Magnetic field text.
- No copy of the old strings is left in src/ or docs/.
- The gate is green.
