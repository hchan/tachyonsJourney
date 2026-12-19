---
id: T-1603
title: Shared mini-game intro helper and intro contract test
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/introLine.ts, src/game/minigames/introLine.test.ts, src/game/minigames/intro.contract.test.ts, src/game/minigames/force/ForceGame.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/spinpair/SpinPairGame.ts, docs/TESTING.md]
---
## Goal
`spec.intro` (the concept line shown before play) is rendered by only three games, each in its own way (ForceGame.ts:314, FossilLayersGame.ts:368, SpinPairGame.ts:313), and no contract test checks it. Add one small DOM helper `introLine(spec, parent)` in `src/game/minigames/introLine.ts` that adds a `<p data-mini-intro>` with the intro text only when the intro is non-empty and returns it (or null). Switch the three games to it, keeping each game's own data attribute if a test uses it, and keep the intro before the how-to-play text. Removal rides on the parent's teardown (no new listeners).
Add `intro.contract.test.ts`, modelled on `howToPlay.contract.test.ts`: for each game listed in an `INTRO_GAMES` array (Force, Fossils, SpinPair for now), a spec with an intro shows it as DOM text, and a spec without one adds no empty node. Later tickets roll the helper out to the other games and add them to the list.
## Acceptance
- Fails first: introLine.test.ts (helper missing) and intro.contract.test.ts fail before the change.
- Existing ForceGame, FossilLayersGame and SpinPairGame tests stay green unchanged; if one pins markup that must change, STOP and report.
- Gate green. code-reviewer and three-disposal-reviewer run before landing.
