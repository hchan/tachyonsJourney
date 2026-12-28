---
id: T-1964
title: Find and trim wasted layers in the 3D backdrops
kind: task
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1959, T-1963]
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---

## Goal

The chapter 1 story screen has the slowest backdrop in software drawing (11 fps headless, see T-1963). Switch layers off one at a time and measure, to find which cost the most, then merge or shrink those without changing the picture.

## Acceptance

- [ ] The report lists each layer's measured cost for the chapter 1, 3 and 12 backdrops.
- [ ] Pictures before and after look the same side by side; frame rates in software drawing go up.
- [ ] Gate green.

## Notes / DO NOT

- Overlapping see-through layers are the suspected cause, not a proven one: measure first.
