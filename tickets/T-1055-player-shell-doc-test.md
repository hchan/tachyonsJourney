---
id: T-1055
title: Test docs/PLAYER-SHELL.md against shell code
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/playerShellDoc.test.ts]
---
## Goal
New test: settings keys reducedMotion and musicOn, the Escape and P keys, and the Resume / Settings / Exit to title labels named in docs/PLAYER-SHELL.md appear in src/game/shell.ts and src/game/ui/applySettings.ts (read as text); createShell is wired in src/main.ts. Read Director.ts only; never edit it. textScaleDoc already covers the percentages.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
