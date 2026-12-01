---
id: T-0210
title: Resolution QA matrix and doc
kind: docs
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0206, T-0207, T-0208, T-0209]
files: [docs/qa/resolutions.md, tickets/README.md excluded]
---
## Goal
MUST-HAVE (owner, 2026-11-30): the game supports many resolutions, up to 1440p (2560x1440) and beyond. Plan: Opus, 2026-11-30 (fixed 1280x720 design space, FIT, higher internal render scale).

Document the matrix and run it headless in the agent's own muted Chrome (never the owner's browser; scratch output in ~/.scratch/qa). Sizes (w x h @ DPR): 1280x720@1, 1366x768@1, 1920x1080@1 and @1.25, 2560x1440@1 and @2, 3440x1440@1, 3840x2160@1, 1024x768@1, 768x1024@2, 390x844@3, 844x390@3. Per size on title, story, Big Bang, a three screen, a mini-game, pause and settings: Phaser buffer width about on-screen width x DPR up to the cap; three canvas box equals Phaser canvas box; overlays inside the canvas box; buttons at least 44px; renderer.info.memory returns to baseline after leaving a chapter. Note SwiftShader is slow at high sizes, so fps is not meaningful. Docs describe only what exists; mark unbuilt items (planned).

## Acceptance
- [ ] `corepack pnpm gate` green; no behaviour change at 1280x720.
