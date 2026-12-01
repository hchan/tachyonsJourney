---
id: T-0098
title: Friendly DOM message when the game cannot start or crashes
kind: feature
status: ready
chapter: none
parent: T-0090
size: S
model: sonnet
depends: []
files: [src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts, src/core/safeStorage.ts, src/core/safeStorage.test.ts]
---
## Goal
Today a boot failure (no WebGL and no canvas, a thrown error in a scene, storage blocked
in private mode) shows a black page. Show a calm DOM message instead: what happened in
kid-friendly words, a "Try again" button (reloads), and the hint to try another browser.
Install it from `main.ts` on `window` `error` and `unhandledrejection` for errors that
happen before the Title is shown; after that, log only (a later crash must not wipe a
running game). Also wrap `window.localStorage` access so a SecurityError falls back to an
in-memory store rather than crashing (the Director's storage argument).

## Acceptance
- [ ] `FatalMessage.test.ts`: renders accessible DOM (role `alert`, focusable button),
  idempotent when called twice, and the storage fallback returns a working in-memory
  store when access throws. Fails without the module.
- [ ] `corepack pnpm gate` exits 0 (`src/main.ts` is a risky path).

## Notes / DO NOT
- No red full-screen colours, no flashing. No network call, no error reporting service.
- Do not change `Director.ts`; only what `main.ts` passes to it.
