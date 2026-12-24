---
id: T-1738
title: ZoneBand land and moon test checks real positions
kind: test
status: ready
chapter: all
parent: none
priority: low
size: XS
model: sonnet
depends: [T-1727]
files: [src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Code review of T-1727: in `ZoneBandGame.test.ts` (about lines 711-724), `b` and `c2` are drawn at the same position as `a`, so their checks cannot fail. Only the `far` check really tests that land patches and the moon move with the planet.

Give `b` and `c2` distinct positions (or remove them) so every check would fail if the land or moon stayed put.

## Acceptance
- Temporarily pinning the land and moon to a fixed x (local experiment, not committed) makes the edited checks fail; note this in the report.
- Gate green.

## Notes / DO NOT
- Test only; do not edit `ZoneBandGame.ts`.
