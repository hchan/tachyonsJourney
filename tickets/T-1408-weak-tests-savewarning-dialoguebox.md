---
id: T-1408
title: Two tests that cannot fail today (SaveWarning detached focus, DialogueBox double advance)
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.test.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
Found by the code-reviewer.

1. `SaveWarning.test.ts` ("does not refocus an element that has left the page", about line 134) passes on the old code. Let the fake element leave `isConnected` undefined and assert no refocus, so it fails against a version that refocuses anything with `isConnected !== false`. If that cannot be made to fail, rename it as a regression guard.
2. `DialogueBox.test.ts` ("advances once, not twice", about line 369) cannot fail, because DialogueBox listens only on the document. Rename it so it does not claim to catch a double advance, or add a real element-listener case that would fail.

Show the fails-first run for any test you keep as a real guard.
