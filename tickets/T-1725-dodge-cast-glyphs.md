---
id: T-1725
title: Dodge ch01 draws Tachyon and Tera as cast orbs
kind: feature
status: ready
chapter: ch01-she-said-yes
parent: none
priority: high
size: S
model: sonnet
depends: [T-1724]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
In ch01's Dodge, the ship is Tachyon (yellow 0xf4f32d, one eye) and the friend to keep near is Tera (two eyes plus blush). Use `drawCastGlyph` from `src/game/minigames/castGlyph.ts` (read-only here). ch11's Dodge look stays as it is.

## Acceptance
- [ ] Fails first: tests assert ch01 draws the player body 0xf4f32d through the glyph and Tera with `eyes: 2, blush: true`; a ch11 test asserts its current look is unchanged.
- [ ] Hit boxes unchanged; existing tests green. Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Read `node_modules/phaser/skills/graphics-and-shapes/SKILL.md`. Do not edit castGlyph.ts; if it needs a change, STOP and report.
