---
id: T-1501
title: content: play Starlight Barcode (ch04.barcode) as a step in ch04
kind: content
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1499]
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch03-ch04-outro.test.ts]
---
## Goal
Add a minigame step for ch04.barcode after the spectrum facts and before ch04.cheer (not between the find-Garry game and ch04.found). No new story wording. Add a step-order check to ch03-ch04-outro.test.ts. Run vitest on affected tests and the gate.
