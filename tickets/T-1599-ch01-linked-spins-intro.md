---
id: T-1599
title: ch01 spin game says the spins are linked before play
kind: content
chapter: ch01
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch01-concept-first.test.ts, src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
ch01.spin asks players to copy or oppose Girl Tachyon's spin, but the linked-spins idea (ch01.fact.entangled) only comes after the game, in the hint and tip. Add an `intro` to the ch01.spin mini-game (the field ch09.force uses): "Your spins are linked! In some rounds yours matches hers, and in others it does the opposite. Watch her and decide." Check how the game uses copy versus opposite and fix the wording to match; report before and after.
Draft wording for the owner. Keep every line at 25 words or fewer. New test ch01-concept-first.test.ts checks that the concept appears in plain words in a story line, fact or the game's own `intro` shown no later than the game step (read `steps` order). If the target beat actually comes after the game in `steps`, or another test pins the edited text, STOP and report.
## Acceptance
- Fails first: the new test fails on today's chapter.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
