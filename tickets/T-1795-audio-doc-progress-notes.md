---
id: T-1795
title: docs/AUDIO.md says which games play progress notes
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1770, T-1771, T-1772]
files: [docs/AUDIO.md]
---
## Goal
The Progress notes section says no game uses `progressNoteCue` yet. The timing game does since T-1770; the platformer (T-1771) and dodge (T-1772) games are next. Describe what has landed and keep `(planned)` only on what has not.

## Acceptance
- The section matches the code.
- Gate green.
- Say when each game plays a note: timing on each good tap before the winning one, dodge at 25%, 50% and 75%, the platformer on each new ledge before the last.
