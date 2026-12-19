---
id: T-1542
title: Platformer lines fit each chapter (ch03 top ledge, ch08 Molly's flag and stops), and ch08 "acorn tree"
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1537, T-1539]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch05-ch09.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Owner decisions (2026-12-19), exact wording:
- Up-level win line (ch03, PlatformerGame.ts ~l.138): "You made it out! Well climbed!" becomes "You reached the top ledge!" (the next ch03 story beat says he is only nearly out). The down-level line "Home at last. Well done!" stays.
- Down level (ch08) only: the goal note (~l.249) becomes "Molly's home is marked with a flag." and the progress line (~l.277) becomes "Stop N of M" instead of "Ledge N of M". The up level keeps "The goal is the last platform, marked with a flag." and "Ledge N of M". Choose by `level.direction`, as the win line already does.
- ch08 mission: "from the Acorn tree" becomes "from the acorn tree" (also in the docs/story/CHAPTERS.md mirror, line 18; README.md is the owner spec and stays as it is).
## Acceptance
- Fails first: tests for both levels' win line, goal note and progress text, and a data test that the ch08 mission has no "Acorn".
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
