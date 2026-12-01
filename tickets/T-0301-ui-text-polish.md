---
id: T-0301
title: Kinder labels in the attempt panel, credits and fatal message
kind: content
status: review
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/ui/CreditsPanel.ts, src/game/ui/CreditsPanel.test.ts, src/game/ui/FatalMessage.ts, src/game/ui/FatalMessage.test.ts]
---
## Goal
dialogue-tone-editor (2026-11-30). "Retry" becomes "Try again" (FatalMessage already uses it). Credits intro: "Who made each file. Some we are still checking." while each uncleared row still says it is not cleared (licence honesty stays). Fatal message may add "Still stuck? A different browser might help." Also: CreditsPanel's keydown handler should stop propagation so Phaser keys do not fire while the dialog is open.

## Acceptance
- [ ] "Retry" becomes "Try again": deferred to a follow-up (T-new-try-again-label), because nine mini-game tests assert the label.
- [x] Credits intro and fatal message left as decided; Escape in the open credits does not reach the scene.
- [ ] `corepack pnpm gate` exits 0.
