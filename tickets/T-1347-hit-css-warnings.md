---
id: T-1347
title: SaveWarning and FatalMessage use the shared HIT_CSS target size
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts, src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts]
---
## Goal
Both hard-code their own size (44px, 2.75rem) while other panels use HIT_CSS (never under 44px, scales with UI scale). Import HIT_CSS in both; tests assert minHeight equals HIT_CSS; the hit-target contract test stays green. FatalMessage runs when the game fails to start: check that importing HIT_CSS does not break the lint/depcruise boundaries or its no-dependency intent. If it does, change SaveWarning only and report FatalMessage as a follow-up. Owner decision (you decide): leave FatalMessage as is when in doubt.
