---
id: T-0176
title: Credits panel from LICENSES.md (split from T-0059)
kind: feature
status: draft
chapter: none
parent: T-0059
size: M
model: sonnet
depends: []
files: [src/core/licences.ts, src/core/licences.test.ts, src/game/ui/CreditsPanel.ts, src/game/ui/CreditsPanel.test.ts, src/game/scenes/TitleScene.ts]
---
## Goal
Import LICENSES.md as raw text at build time (?raw), parse with a pure function, show a DOM panel from the Title listing file, author, licence and status. UNKNOWN rows shown honestly. T-0059 keeps only the replace-unlicensed-files work.

## Acceptance
- [ ] Parser returns every row; panel is DOM text, keyboard-closable, listeners removed.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
