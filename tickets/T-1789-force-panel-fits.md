---
id: T-1789
title: The force game text fits at large sizes
kind: fix
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
From the review of T-1774. The bottom panel has no height limit, and the visible status line made it taller. At large text sizes it may cover the wire or push words off the top.

- Look first, headless on the laptop (`corepack pnpm qa ... --local`, or a small script in `~/.scratch/`): text size at its largest, and 200% zoom, with the status line showing.
- If it covers the wire or runs off the top, limit the height and let the panel scroll (`overflow:auto`, `pointer-events:auto` only while it scrolls). If it fits, change nothing and say so.
- When the second wrong push opens the miss panel, use a short status line without the left-hand hint, because the focused button already reads it out.

## Acceptance
- Before and after screenshots in the report.
- Fails first: the status line on the second wrong push does not repeat the hint.
- One polite live region, as now.
- Gate green, including build.
