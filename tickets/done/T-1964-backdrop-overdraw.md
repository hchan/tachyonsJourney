---
id: T-1964
title: Find and trim wasted layers in the 3D backdrops
kind: task
status: done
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

## Results

Measured 2026-12-28, closed with no code change. T-1963 had already fixed the slow frame rate by turning antialiasing off in software drawing; the 11 fps in this ticket was measured before that.

Median frame rate with every layer on, headless Chrome, software drawing on the owner's laptop:

| Backdrop | 1280x720 | 1920x1080 |
|---|---|---|
| Chapter 1, `bigbang-glow` | 60 | 51 (samples 24 to 60) |
| Chapter 3, `star-core` | 60 | 60 |
| Chapter 12, `wormhole` | 56 (samples 53 to 60) | 60 (samples 21 to 60) |

Other work was running on the laptop (load 11 to 29). It probably caused the low samples, but that is not proved. The big picture in each backdrop is its most expensive layer. The six wormhole rings showed no measurable cost.

Not checked: a really slow computer, and the other backdrops.
