---
id: T-new
title: Settings text-size choice can end up scrolled out of view after the size changes
kind: bug
status: draft
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2028]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts]
---

## Goal

In a small window, choosing another text size with the arrow keys resizes the Settings panel after the new radio has
taken focus, so the focused radio can be left partly or fully above the top of the panel. Measured in headless Chrome
while T-2028 was built (and before that change): at 480x270, starting at the largest text, one ArrowUp leaves the focused "Huge" radio
and its ring about 90px above the panel's top edge (the radio is about 50px tall).

## Acceptance

- [ ] At 480x270 and 640x360, after each arrow key in the text-size group the focused radio and its focus ring are
      inside the panel, above the Done row.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Keep the focus order, the wording and what each setting does.
