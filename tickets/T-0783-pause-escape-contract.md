---
id: T-0783
title: Panel contract accepts alertdialog and treats PauseMenu's Escape toggle correctly (covers T-0782)
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
PauseMenu is a KNOWN_GAP: "focus not returned to the opener". Escape closes it but a second Escape reopens it by design, so the contract's double Escape ends with focus on Resume. Give the contract a toggle-aware check for PauseMenu, empty KNOWN_GAPS, and bring ACCESSIBILITY.md's gap lists up to date.
## Acceptance
- [ ] (from T-0782) checkContract accepts role `dialog` or `alertdialog`; ConfirmDialog moves from KNOWN_GAPS to the real list and passes; a new case proves a root with role `region` still fails with 'root has no dialog role'. Do not edit ConfirmDialog.ts.
- [ ] checkContract takes an option `escapeToggles`; for PauseMenu it sends ONE Escape and checks close-once, DOM removed, focus back on the opener.
- [ ] A new case proves the toggle check still fails if focus is not returned.
- [ ] KNOWN_GAPS is empty; the "known gaps" test asserts `[]`.
- [ ] docs/ACCESSIBILITY.md lists no known contract gaps. Its "Known gaps" line and "Gaps found" items 1-3 match the code: contrast.test.ts covers the dialogs; the Fact book is in PauseMenu; live reduced motion is per scene (link docs/REDUCED-MOTION.md instead of listing scenes).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not change PauseMenu.ts. Keep the T-0044 audit date; mark fixed audit items "(fixed)" rather than deleting them.
