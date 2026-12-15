---
id: T-1164
title: Docs: synth visibility and settings listener isolation
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/AUDIO.md, docs/PLAYER-SHELL.md]
---
## Goal
AUDIO.md connectSynth: the synth skips unlock while the page is hidden and unlocks on the first gesture once visible (T-1153, T-1154). PLAYER-SHELL.md: Director.updateSettings catches a throwing listener so others still run, storage written first (T-1152). Check the unlock path in source.
Docs describe only what exists: check each claim against the source and tests; mark anything planned as (planned). No GPU host details. docs-links test must stay green.
Acceptance: corepack pnpm test passes (docs tests).
