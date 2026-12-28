---
id: T-2027
title: Say in the keyboard and accessibility docs that a press shows hidden words first
kind: docs
status: ready
chapter: none
parent: T-1933
priority: low
size: S
model: haiku
depends: [T-2025]
files: [docs/KEYBOARD.md, docs/ACCESSIBILITY.md]
---

## Goal

Both docs say Enter or Space finishes a line and then moves on. Since T-2025, when a finished line has words below the
bottom of the dialogue box, a press (click, Enter or Space) jumps down to them first, keeping the last line already read
at the top. A line that advances by itself keeps its timing.

## Acceptance

- [ ] The "Dialogue box" row in `docs/KEYBOARD.md` and the "Enter or Space" row in `docs/ACCESSIBILITY.md` say so.
