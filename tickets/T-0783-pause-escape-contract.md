---
id: T-0783
title: Decide how the panel contract treats PauseMenu (Escape toggles the menu)
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
PauseMenu is a KNOWN_GAP: "focus not returned to the opener". Escape closes it but a second Escape reopens it by design, so the contract's double Escape ends with focus on Resume. Either give the contract a toggle-aware check for PauseMenu (one Escape closes and returns focus) or change PauseMenu. Then remove it from KNOWN_GAPS.
