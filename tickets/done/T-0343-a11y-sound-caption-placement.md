---
id: T-0343
title: "A11y: sound captions sit above the dialogue box and scale with the UI"
kind: feature
status: done
chapter: none
parent: T-0044
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, tickets/done/T-0343-a11y-sound-caption-placement.md]
---
## Goal
Part D of the T-0044 accessibility pass. The sound caption (SoundCaption.ts:47-50) is at `bottom:1rem` with no z-index, so the dialogue box (z-index 3, bottom 40px) covers it during story beats. Its fixed `1rem sans-serif` font also ignores `--ui-scale` and the game fonts.
- Place it top-centre: `top: max(0.75rem, env(safe-area-inset-top))`, still centred with `left:50%` and `translateX(-50%)`. Keep it clear of the Menu button on the top right: max-width about 60%.
- z-index 4: above the dialogue box (3), below dialogs and the menu (20 and up).
- Font size `uiFont(1)` and the `bodyFontStack()` family (same helpers DialogueBox uses).
- Keep `role=status`, `aria-live` and `pointer-events:none`.

## Acceptance
- [ ] Tests (fail before the change): the caption uses top placement, a z-index between 4 and 19, and a font size that follows `--ui-scale`.
- [ ] `corepack pnpm gate` passes.
