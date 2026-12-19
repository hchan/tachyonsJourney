---
id: T-1568
title: Fossil layers intro moves into ch08 data and shows howToPlay
kind: content
chapter: 8
status: draft
priority: normal
size: XS
model: sonnet
parent: none
depends: [T-1567]
files: [src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
Delete `INTRO_LINE` from FossilLayersGame.ts. Set the ch08 fossils spec `intro` (from T-1567) to "Fossils are the stone-hard remains of living things from long ago." (recommended, owner may veto). Its old second sentence repeated `howToPlay`, which now shows as its own static line.
## Acceptance
- Fails first: a test finds the data intro and `howToPlay` in the DOM, and the scene file has no "stone-hard".
- The gate is green.
