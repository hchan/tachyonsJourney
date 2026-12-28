---
id: T-2028
title: Settings Done row sits at the panel's bottom edge in tiny windows
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2025]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts]
---

## Goal

At 480x270 with the largest text, the Done row of the Settings panel sits above the panel's bottom edge, and options
show underneath it as the panel scrolls. Seen in a headless Chrome picture while T-2022 was built.

Likely cause, from reading only (confirm it first): the row is `position: sticky; bottom: 0`, so it stops at the panel's
bottom padding (`1rem`), and that padding grows with the text size. Options then scroll through the padding strip.

Also check the focused control: the sticky row may cover it when Tab moves down the panel in a short window.

## Acceptance

- [ ] At 480x270 and 640x360 with the largest text, nothing shows below the Done row at any scroll position.
- [ ] Tab and Shift+Tab through every control leave the focused control and its focus ring clear of the Done row
      wherever the control fits in the space above the row.
- [ ] A test that fails without the change.
- [ ] 1280x720 at normal text looks the same as before (pictures), in normal colours and high contrast.

## Notes / DO NOT

- Keep Done always in view, 44px targets, the focus order, the wording and what each setting does.
- Do not shrink the text.
