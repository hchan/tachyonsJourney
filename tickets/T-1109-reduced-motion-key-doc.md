---
id: T-1109
title: Docs: REDUCED-MOTION.md names the shared registry key
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/REDUCED-MOTION.md]
---
## Goal
Line 7 says changedata-<REGISTRY_REDUCED_MOTION_KEY>, which is only MiniGameScene's local alias; lines 31 (Hydrogen) and 33 (WinSparkle) hand-write changedata-reducedMotion but now build it from REDUCED_MOTION_REGISTRY_KEY (T-1097, T-1098). Add a sentence near line 5 naming src/game/reducedMotionRead.ts as the only place the key is defined. Acceptance: docs-reviewer clean; only that file changes.
