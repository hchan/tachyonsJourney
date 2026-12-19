---
id: T-1604
title: frameMotion contract proves "no update()" exemptions
kind: test
chapter: none
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/game/minigames/frameMotion.contract.test.ts]
---
## Goal
frameMotion.contract.test.ts exempts some games with a "no update()" reason that nothing checks. For every exemption with that reason, assert `Object.hasOwn(Cls.prototype, 'update') === false`, so a game that later gains an update() loses its exemption and is tested. Leave the other exemption reasons (such as the TimingRing one at about line 133) as they are.
## Acceptance
- Fails first: show, with a throwaway local stub (not committed), that a class with its own update() makes the new check fail; say so in the report.
- Only this file changes. Gate green. code-reviewer runs before landing.
