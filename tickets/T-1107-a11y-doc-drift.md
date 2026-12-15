---
id: T-1107
title: Docs: ACCESSIBILITY.md matches Skip, fact position line, epilogue cards
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/ACCESSIBILITY.md]
---
## Goal
Fix stale claims: line 26 says the Next/Continue button is described by the card; since T-1095 it is aria-describedby a persistent p#fact-position-N with aria-live=polite and aria-atomic=true whose text changes. Line 28 covers only Big Bang: add Wormhole, and that Skip takes focus when shown and releases it before removal (T-1094). Line 48 names key reducedMotion in shell.ts: it is REDUCED_MOTION_REGISTRY_KEY in src/game/reducedMotionRead.ts. Add a row for the epilogue cards (T-1096): details role=group named by its heading, a list, each item named 'title, tag, found state', tag and state spans aria-hidden. Acceptance: each claim matches code; docs-reviewer clean; only that file changes.
