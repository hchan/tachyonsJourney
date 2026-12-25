---
id: T-1928
title: Skip for now shows without scrolling on the miss panel at 480x270
kind: bug
status: dropped
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1924]
---

## Goal

Seen while building T-1924, in headless Chrome: at 480x270 with Text size largest, the panel's buttons wrap to two rows and the panel is too short for them, so on the second and third miss "Skip for now" starts at y 256 of 270 and most of it is below the edge until the panel is scrolled. It was seen in `ch03.game` and `ch08.game`; the panel is shared, so other games are likely to be the same (not checked).

## Acceptance

- [ ] At 480x270, Text size largest, every button of the miss panel is wholly in the window when the panel opens, or the report says why that cannot be done without losing the words.
- [ ] At 1280x720 with normal text nothing changes.
- [ ] A test that fails without the change.

## Notes / DO NOT

- DO NOT change any wording.

## Dropped

2026-12-24, main session. The button is reachable by scrolling the panel, and showing three buttons whole at 480x270 with the largest text would leave no room for the words.
