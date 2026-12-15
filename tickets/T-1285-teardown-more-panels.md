---
id: T-1285
title: Teardown contract covers more DOM panels
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.teardown.contract.test.ts]
---
## Goal
Add Explore, WordBook, Credits, CosmicCalendar, Discoveries, FactBook, BonusGames and Friends to PANELS, with the open arguments used in panels.a11y.contract.test.ts. PauseMenu stays out (Escape toggles it). Each must pass checkTeardown. If one leaks, report it as a T-new follow-up and do not fix it.
