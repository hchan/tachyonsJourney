---
id: T-1554
title: ch11 intro and beyond lines follow the tone and science review
kind: content
chapter: ch11-war-within-the-universe
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-war-within-the-universe.test.ts]
---
## Goal
Review of T-1551 (2026-12-19, recommended wording, owner may veto). Keep the ids, speakers and tags.
- intro.1 (~l.33): "Ingrid was right" gave the answer away before intro.5. New: "Is the stretching slowing down, or speeding up? Ingrid had promised a surprise. A universe that grows is a universe with a story."
- intro.5 (~l.53): say what was seen before what it means. New: "In 1998, astronomers found that space is stretching faster and faster. So the push seems to be winning! There's lots left to learn."
- beyond.2 (~l.83): give the reason, and say the light is leaving now. New: "So light leaving the farthest galaxies today may never reach us. The space in between grows faster and faster! How amazing is that?"
## Acceptance
- Fails first: the pinned ch11 tests assert the three new lines.
- No copy of the old intro.1, intro.5 or beyond.2 text is left in src/.
- The gate is green.
