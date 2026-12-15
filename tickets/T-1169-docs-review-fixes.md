---
id: T-1169
title: Docs: fix stale save sentence and pause-menu wording
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/ARCHITECTURE.md, docs/UI-SCALE.md, docs/TESTING.md]
---
## Goal
From the docs review of T-1161 to T-1165.
1. docs/ARCHITECTURE.md line ~88: "unknown chapter ids are dropped" is stale after T-1165. Say an unusable save becomes a fresh save and an unknown chapter id in a current-version save resumes at the first unfinished chapter (see SAVE-FORMAT.md); v0/v1 saves with an unknown id still start fresh.
2. docs/UI-SCALE.md line ~22: absolute children list names the pause menu, but the pause panel is position: fixed (index.html [role=dialog]); only the Menu button is absolute. Say "Menu button". Also list the Hint button (MiniGameScene) among absolute children.
3. docs/TESTING.md ~line 33: wrap the very long paragraph before the bullet list.
Verify against source. Acceptance: pnpm test green.
