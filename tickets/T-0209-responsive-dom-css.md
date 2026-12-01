---
id: T-0209
title: Responsive DOM CSS and safe areas
kind: code
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/DialogueBox.ts, src/game/ui/PauseMenu.ts]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

Use 100dvh for #game; scale fonts with clamp(); DialogueBox max-height must not cover most of a landscape phone (cap by canvas height); PauseMenu respects env(safe-area-inset-*); buttons at least 44px. Add a non-blocking, dismissible 'turn your device sideways' hint in portrait under 600px wide (DOM text, role=status). Keep the T-0196 dialog CSS rules.

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
