---
id: T-0044
title: Accessibility and photosensitivity pass
kind: task
status: ready
chapter: all
parent: none
size: M
model: opus
depends: [T-0022, T-0023, T-0024]
files: [docs/ACCESSIBILITY.md]
---
## Goal
Run a11y-ux-reviewer: keyboard, focus, contrast 4.5:1, reduced motion, 3 flashes per second, colour is never the only cue, screen-reader text.

## Acceptance
- [ ] Reviewer verdict clean.

## Status note (T-0377)
Parts A-F landed as T-0340 (3a9e7fa), T-0341 (9851410), T-0342 (f68579e), T-0343 (8ec7e4a), T-0345 (1878adf) and T-0346 (01b1ab5, docs). Left open because the acceptance is not met. Remaining:
- No `a11y-ux-reviewer` verdict was recorded (docs/ACCESSIBILITY.md still calls the agent planned).
- Colour-is-never-the-only-cue and 4.5:1 contrast checks are still "planned check" in docs/ACCESSIBILITY.md.
- Nothing sets the `textScale` registry key from `Settings.textSize` yet.

## Audit note (2026-12-01)
All depends (T-0022, T-0023, T-0024) are done. Remaining work is listed in the T-0377 note above.
