---
id: T-1271
title: KEYBOARD.md lists held keys as holds
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md, src/game/keyboardKeys.doc.test.ts]
---
## Goal
docs/KEYBOARD.md says each key that may be held is listed as "holds", but the ch02.kitchen, ch08.fossils, ch10.game, ch10.redshift and ch09.game rows never say it for movement or step keys that heldKey.contract.test.ts allows to hold. Read ALLOWED_HELD there, then edit only those rows to say which keys hold (docs describe what exists; no invented behaviour). Extend keyboardKeys.doc.test.ts to assert every allowed-held key's row says holds (red first). Run docs-reviewer. Never push.
