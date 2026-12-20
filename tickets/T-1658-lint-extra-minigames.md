---
id: T-1658
title: Lint extra mini-games and tip cards in story-text-lint
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/story-text-lint.test.ts]
---
## Goal
collectFields() reads only ch.miniGame and facts. Also collect extra mini-game specs (mission, howToPlay, hint), intro, and tip titles and bodies. Existing violations go into KNOWN_VIOLATIONS (update the known-keys count test if needed); do NOT rewrite story text. Test file only.

## Acceptance
- A planted extra spec with a lint-breaking hint is reported (fails first). Whole-folder vitest src/story, typecheck, lint.
