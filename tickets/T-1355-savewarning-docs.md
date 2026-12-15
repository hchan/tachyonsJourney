---
id: T-1355
title: SAVE-FORMAT and UI-HELPERS describe the save-failure notice
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/SAVE-FORMAT.md, docs/UI-HELPERS.md]
---
## Goal
The Writing and a full storage section stops at progress simply is not kept and never mentions src/game/ui/SaveWarning.ts (T-1144, T-1306, T-1311), wired in src/main.ts. Both docs say when the notice shows, that it can be dismissed and never blocks play, and link the tests. Describe only what exists in code.
