---
id: T-1053
title: Test docs/LEARN.md against ExplorePanel
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/learnDoc.test.ts]
---
## Goal
New test reading docs/LEARN.md: the four button labels and the 'Could not open that. Please try again.' line match src/game/ui/ExplorePanel.ts (read as text, no edit); 'two chapters' matches MIN_RECAP_CHAPTERS; the four panel files named exist; SN-041 and SN-042 are rows in docs/SCIENCE-NOTES.md. Do not edit docs or source.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
