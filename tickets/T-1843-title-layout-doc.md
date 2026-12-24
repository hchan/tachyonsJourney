---
id: T-1843
title: Update the short-screen Title layout section in docs/UI-SCALE.md
kind: docs
status: draft
chapter: none
parent: none
priority: low
size: S
model: haiku
depends: []
files: [docs/UI-SCALE.md]
---

## Goal

"Title layout on short screens" in `docs/UI-SCALE.md` still describes the wrapping flex column with a `max-height` formula. T-1840 replaced it, so describe what `buildTitleDom` does now.

## Acceptance

- [ ] `grep -c '699000px' docs/UI-SCALE.md` prints 0.
- [ ] The section says: at 700px window height and up the buttons are one column; below that they are centred rows that wrap (`TITLE_BUTTONS_CSS`, a media query in a `<style>` element inside the Title section); the section scrolls vertically when the rows do not fit.

## Notes / DO NOT

- The jsdom test only checks the styles set. No suite in this ticket checks the real layout.
