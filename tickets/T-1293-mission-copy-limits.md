---
id: T-1293
title: Word limits for mission, how-to-play and spoken
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/missionCopyLength.test.ts]
---
## Goal
New test: mission at most 20 words, howToPlay at most 40 (main and extra games), spoken at most 25. Planted long field fails. If real data exceeds a limit, list it in KNOWN with a comment and report it; do not change wording.
