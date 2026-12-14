---
id: T-0346
title: "A11y: ACCESSIBILITY.md covers the T-0044 pass; Credits button uses HIT_CSS"
kind: docs
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: [T-0340, T-0341, T-0342, T-0343, T-0345]
files: [docs/ACCESSIBILITY.md, src/game/ui/CreditsPanel.ts, src/game/ui/CreditsPanel.test.ts, tickets/done/T-0346-a11y-docs-credits-button.md]
---
## Goal
Part F, the last part of the T-0044 accessibility pass.
- CreditsPanel.ts:70-71 sizes its button with a fixed `2.75rem`. Use `HIT_CSS` from `src/core/uiScale.ts` for minHeight and minWidth, like the other buttons, so the hit area follows `--ui-scale` and never drops under 44px.
- Update docs/ACCESSIBILITY.md to describe what now exists (read the landed code; describe only what is there):
  - the global yellow `:focus-visible` ring (T-0340);
  - sound captions in high contrast and at the top centre, above the dialogue box (T-0340, T-0343);
  - the dialogue live region outside the button, the short label with `aria-describedby` (T-0341), and live reduced-motion changes during a story (T-0342);
  - the visible fact-card tier hint, and the Next button described by the card (T-0345).
  Fix the "Known gaps" list to match. Add these owner decisions to the Open decisions table: X6, should the fact-card hint always show or sit behind a setting (now: always); X7, is the yellow focus ring right in every mode (now: yes).

## Acceptance
- [ ] A CreditsPanel test checks that the button's min size uses `HIT_CSS` (fails before).
- [ ] Every claim in the doc matches the code; no planned item without `(planned)`.
- [ ] `corepack pnpm gate` passes (it includes docs link checks).
