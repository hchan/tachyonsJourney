---
id: T-1360
title: Tidy SAVE-FORMAT list break, duplicate notice facts and D11 row
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1357]
files: [docs/SAVE-FORMAT.md, docs/UI-HELPERS.md, docs/RELEASE-CHECKLIST.md]
---
## Goal
Docs review of T-1355/T-1358 found: (1) SAVE-FORMAT.md ~line 57 the save-failure notice bullet is split from the list above by a blank line; remove it. (2) The notice facts (text, 44 px button, once, rethrow) are written in both SAVE-FORMAT.md and UI-HELPERS.md; shorten the SAVE-FORMAT bullet to one sentence linking UI-HELPERS.md#savewarningts. (3) Say "once in practice, because safeStorage stops using real storage after the first throw" instead of "once per page load". (4) UI-HELPERS.md names HIT_CSS without its path (src/core/uiScale.ts); add it. (5) RELEASE-CHECKLIST D11 stacks an Update and an Annotation note and the opening "11 written chapters" wording is stale; rewrite the row once, keeping the decision itself unchanged. Describe only what exists in code.
