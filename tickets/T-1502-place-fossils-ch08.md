---
id: T-1502
title: content: play Fossil Layers (ch08.fossils) in ch08, then update the docs
kind: content
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1499, T-1500, T-1501, T-1496]
files: [src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch06-ch08-outro.test.ts, docs/GAME-DESIGN.md, docs/story/MINIGAME-PLAN.md, docs/CHAPTER-FLOW.md]
---
## Goal
Add a minigame step for ch08.fossils after the facts and before ch08.game (Molly's platformer still leads to ch08.home). No new story wording. Add a step-order check. Then update the three docs to say ch02.kitchen, ch04.barcode and ch08.fossils are chapter steps and only ch10.redshift is bonus-only (docs describe only what exists; also the dev startMiniGame entry opens the first mini-game step). Run vitest and the gate.
