---
id: T-1648
title: Bring UI-HELPERS.md up to date
kind: docs
status: dropped
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/UI-HELPERS.md]
---
## Goal
Fix stale items: speakers.ts exports KNOWN_SPEAKER_IDS (speakers.ts:15) and the known-speaker list lacks molly (:11); FatalHandle is now { root, dispose() } (FatalMessage.ts:9-13); Teardown is not none: REARM_MS (3 s) re-enables Try again, dispose() clears it, and a held Enter or Space is ignored (FatalMessage.ts:18,54-57,68); describe the stage frame safe-area padding (stageFrame.ts:73-79). Add short sections for fonts.ts (loadFonts, font-stack functions, fontUrl) and particleTexture.ts, and point applySettings and uiRoot at docs/UI-SCALE.md. Note that bootGuard discards the FatalHandle (bootGuard.ts:42) as a fact only. Docs describe only what exists.

## Acceptance
- Every export of the covered files appears. No invented paths. Only the doc changes. Run docs-reviewer. Gate green.
