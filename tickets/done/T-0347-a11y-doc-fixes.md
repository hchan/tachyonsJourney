---
id: T-0347
title: "Docs: fix stale facts in ACCESSIBILITY.md (Skip size, Big Bang audio, settings, T-0044 status)"
kind: docs
status: done
chapter: none
parent: T-0346
size: XS
model: sonnet
depends: [T-0346]
files: [docs/ACCESSIBILITY.md, tickets/done/T-0347-a11y-doc-fixes.md]
---
## Goal
The docs-reviewer pass on T-0346 found four stale lines in docs/ACCESSIBILITY.md:
- Skip is not 48 px tall: it uses `HIT_CSS` (at least 44 px).
- There is no "1.2 s scream fade": the scream became a soft whoosh (T-0154), and reduced motion uses quieter `reducedLayers`.
- The mute toggle is not "T-0042 (planned, blocked)": T-0042 was dropped, and the Settings panel has Sound, Music and Effects toggles and a Volume slider.
- The `a11y-ux-reviewer` agent is not marked `(planned)`.

## Acceptance
- [ ] The four lines match the code.
- [ ] `corepack pnpm gate` passes.
