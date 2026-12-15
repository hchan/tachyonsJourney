---
id: T-1144
title: DRAFT: tell the player when progress cannot be saved
kind: task
chapter: none
status: draft
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts]
---
## Goal
Draft for owner. Director ignores the boolean writeSave returns, so a blocked or full storage is silent. Wrap the storage shell.ts hands to Director to record a failed setItem and show one dismissible DOM role=status line, never blocking play. Proposed wording, draft for owner: "Progress can't be saved on this device. You can keep playing." Owner questions: is a notice wanted at all (docs/NO-GAME-OVER.md row 16 says storage failure never blocks; a notice does not block), and the wording and privacy text are the owner's. Related: T-1085 (earlier saves hidden after a mid-session failure). Acceptance: setItem throwing mounts the notice once, teardown removes it, a successful write shows nothing. Reviewers: dialogue-tone-editor, code-reviewer.
