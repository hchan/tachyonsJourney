---
id: T-0920
title: Ask for a hint any time in every mini-game
kind: feature
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, docs/MINIGAMES.md, docs/NO-GAME-OVER.md]
---
## Goal
Today `spec.hint` only shows after the first miss (`panelState` returns showHint false when failedAttempts < 1). Add a "Hint" button (DOM, HIT_CSS size) to the shared mini-game frame, visible from the start (main-session decision 2026-12-01). Pressing it shows the attempt panel with only the hint and tip: no Retry or Skip, and it does not count as a miss. The panel is `role=status` so screen readers read the hint. Also fix docs/MINIGAMES.md:94, which cites T-0456, an id that exists in no ticket or commit. Describe the button in MINIGAMES.md and NO-GAME-OVER.md.
## Acceptance
- [ ] Fails first: in `attemptPanel.test.ts`, `panelState(0, false, { asked: true })` gives showHint true and showRetry/showSkip false.
- [ ] Fails first: in `MiniGameScene.test.ts` (sceneHarness), clicking `[data-hint-button]` before any miss shows the spec.hint text and `failedAttempts` stays 0.
- [ ] The button and its listener are removed on shutdown. `a11y.contract.test.ts` and `reducedMotion.contract.test.ts` stay green (exactly one aria-live region per game).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No hotkey (it would clash with game keys). Leave RatioMixerGame alone (T-0921). Main session runs three-disposal-reviewer and code-reviewer.
