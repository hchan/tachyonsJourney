---
id: T-0058
title: Epic: trailer and 3D showpieces (after the mini-games)
kind: epic
status: draft
chapter: none
parent: none
size: L
model: opus
depends: []
files: []
---
## Goal
Title -> Big Bang -> inflation -> journey -> space -> black hole as a short data-driven trailer; three.js showpieces only if the spike passed.

## Acceptance
- [ ] Human check.

## Split (main session, 2026-12-20)
The split followed a read-only planner. Children, in order: T-1685 (shot data and timeline maths), T-1686 (TrailerScene), T-1687 (Director.playTrailer and the Title button). T-0020 and T-0024 are done.
- How it starts: a "Watch the trailer" button on the Title. It is not an idle attract mode, which would be unasked-for motion and would fight the screen reader and open panels.
- Showpieces: reuse `ChapterStage` with the existing backdrop ids. There is no new ThreeStage class.
- The trailer is silent. Skip, or the end of the trailer, returns to the Title with focus on the button.
- Dropped: idle attract.
