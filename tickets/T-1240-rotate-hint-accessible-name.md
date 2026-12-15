---
id: T-1240
title: Rotate-hint button accessible name includes its visible text
kind: bug
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1239]
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
DRAFT for owner: the button shows 'OK' but aria-label is 'Dismiss hint', so voice control 'click OK' fails. Owner picks the wording: keep 'OK' with no aria-label, or 'OK, dismiss hint'. Test: accessible name contains the visible text.

Owner said "you decide" (2026-12-15). Decision: keep the visible text "OK" and remove the aria-label so the accessible name is the visible text.
