---
id: T-0403
title: Fact book review fixes (code and tone)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0401]
files:
  - src/game/scenes/TitleScene.ts
  - src/game/scenes/TitleScene.test.ts
  - src/game/ui/FactBookPanel.ts
  - src/game/ui/FactBookPanel.test.ts
  - src/game/ui/FactCardView.ts
  - src/game/ui/FactCardView.test.ts
---

## Goal

Reviews of T-0401 (2026-12-01). The main session approved this wording.

Code:
- `TitleScene.ts` (fact-book handler): with no Director, return early like `onSettings` does, instead of showing an empty book to a player who has a save.
- Make `factBook` required in `TitlePanels`, like the other panels; drop the `?? openFactBookPanel` fallback.
- `FactBookPanel.ts` close: restore focus only if `previous?.isConnected`.
- Group the new imports with the other core and story imports.

Tone:
- Each card shows only its tag label ("Established", "Best idea", "What if"). Explain the three once, under the intro: "Established: tested many times. Best idea: our best guess so far. What if: a fun question, not a known fact."
- Intro: "Every fact you have found, chapter by chapter."
- Empty state: "Finish a chapter to start filling your Fact book!"
- Region label: "Your facts".
- `FactCardView.ts` what-if hint: "A fun what-if question, not a known fact." (replaces "An imaginative question...").

Update tests pinning old strings. Do NOT run Prettier on files outside this list. Report every player-facing string changed.

## Acceptance

- New tests fail first: no-Director does not open an empty book; one card shows its label without the long hint; the legend appears once.
- `corepack pnpm gate` exits 0.
