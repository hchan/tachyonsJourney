---
id: T-new
title: Draw the fossils instead of using emoji on the fossil cards
kind: feature
status: draft
chapter: ch08
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1956]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

The fossil cards use emoji: Trilobite shows a shrimp, and Dimetrodon and Stegosaurus show the same bone. Draw a small recognisable fossil for each (segmented trilobite, sail-backed Dimetrodon, plated Stegosaurus, T. rex skull, mammoth tusks), and consider showing each one in its dug-out hollow when the layers open.

## Acceptance

- [ ] Each card has its own picture, hidden from screen readers; names and card behaviour are unchanged.
- [ ] A test that fails without the change; everything created is removed on shutdown; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md. No image files or new dependencies. No invented creatures or science claims.
- DO NOT change rules, wording, hit areas, focus order or text layout.
