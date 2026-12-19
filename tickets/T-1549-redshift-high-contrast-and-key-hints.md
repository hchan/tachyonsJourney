---
id: T-1549
title: Redshift game supports high contrast and shows visible key hints
kind: code
chapter: ch10-the-runaway-galaxies
status: ready
priority: high
size: M
model: sonnet
parent: none
depends: []
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
Polish audit (2026-12-19); the owner's standing rule is to take the recommended fix.
- High contrast: RedshiftGame never reads `data-high-contrast`. It has a strip fill 0x202020 (~l.271) and cards `#303030` (~l.350). Read the attribute once at build, as DodgeGame.ts and StringGame.ts do. When it is on, use black cards with a 3 px white border and a white outline on the strip.
- Key hints (~l.328-333): keep each aria-label and aria-keyshortcuts as they are. Add a visible aria-hidden key span, following the ForceGame.ts pattern (~l.267). Visible labels: "← Move left", "→ Move right", "Enter Check".
## Acceptance
- Fails first: tests for the high-contrast card and strip styles and for the visible key spans (aria-hidden, aria-label unchanged).
- The ariaKeyshortcuts contract test stays green. The gate is green.
