---
id: T-1056
title: PRIVACY.md says one storage key, code writes three
kind: docs
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/PRIVACY.md, public/privacy.html]
---
## Goal
docs/PRIVACY.md says progress and settings live under "one key". The code also uses
`tachyon.feedback.v1` (`FEEDBACK_KEY`, src/core/feedback.ts, wired in src/game/shell.ts) and
`tachyons-journey.save.unreadable` (`UNREADABLE_KEY`, src/core/save.ts). Update both privacy
texts (or drop a key) so they are true. Found by T-1054; src/game/privacyDoc.test.ts only
allows `localStorage` handle plumbing in main.ts, shell.ts and TitleScene.ts.
