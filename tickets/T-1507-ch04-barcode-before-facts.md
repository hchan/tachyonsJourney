---
id: T-1507
title: ch04 barcode game runs after the escape beat, before the facts
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch03-ch04-outro.test.ts]
---
## Goal
Science review of T-1501 found that with ch04.barcode between the escape facts and ch04.cheer, Garry's "Thanks! I didn't think it was going to be that tough!" now reads as being about the barcode. Move the `{ kind: 'minigame', miniGameId: 'ch04.barcode' }` step so it runs after the escape beat and before the facts steps, so the facts and the cheer follow the escape directly. No story text is reworded. Update the step-order test in ch03-ch04-outro.test.ts to the new order (it must fail against the old order).
