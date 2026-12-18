---
id: T-1523
title: Barcode QA bot solves the star from miss hints
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1521]
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
The ch04 barcode bot (`barcodeMove`) picks "1 Hydrogen", checks, misses and skips, so QA never wins the game. The star's lines are canvas-only, but the DOM gives enough: `[data-element]` buttons with `aria-pressed`, `[data-barcode-round]` text, and `[data-barcode-status]` after a miss ("One of your picks adds a line the star does not have" when a pick is wrong; "Look near N nm" naming the first line of a missing element; see `src/game/minigames/barcode/StarBarcodeGame.ts` ~l.235 and `src/core/spectralLines.ts` ~l.110). Retry clears the picks.
- Add a pure exported `barcodeNext(memory, {pressed, roundText, status})` returning the next action (press element X, Check, or Retry). Memory holds known-in and known-out elements and resets when the round text changes. After a miss with a lone pick and "adds a line", that element is out; "near N" marks the element whose line is nearest N as in. Otherwise press each known-in element, then Check.
- In the `mg-barcode` case, prefer Retry over Skip while the bot is still solving (keep the existing per-game cap and stuck detector as the backstop).
- Import the line table from `src/core/spectralLines.ts` (tools/qa already imports src/core).
## Acceptance
- Fails first: a test simulating a hydrogen+calcium star expects Check with exactly those two pressed within 3 misses; the current bot fails it. Another test: "near 588" maps to helium and "near 589" to sodium.
- A test pins the two status strings the bot parses, so a wording change breaks the test, not QA silently.
- Fails-first proof via a mutated copy under ~/.scratch, never in place.
