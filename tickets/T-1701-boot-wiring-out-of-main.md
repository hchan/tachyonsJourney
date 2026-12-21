---
id: T-1701
title: Move boot wiring out of main.ts into a tested boot module
kind: code
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/main.ts, src/game/boot.ts, src/game/boot.test.ts, src/game/playerShellDoc.test.ts, src/game/privacyDoc.test.ts, docs/PLAYER-SHELL.md]
---
## Goal
`src/main.ts` holds untested boot logic. Move it into `src/game/boot.ts` as an exported function that takes its dependencies (document, game factory, location) so it can be tested, and leave `main.ts` as a thin call. Cover in `boot.test.ts`: the fatal-error path (a readable DOM message, no blank screen), the dev chapter-jump parameter, teardown on the game's DESTROY event (listeners and DOM nodes removed), and the E2E probe hook.

## Acceptance
- [ ] Fails first: `boot.test.ts` exists and fails before `boot.ts` does.
- [ ] Behaviour unchanged; the entry chunk stays within budget (`corepack pnpm gate` includes `size`).
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Do not touch `Director.ts` or the vite config. If depcruise forbids an import from `src/game`, STOP and report.
