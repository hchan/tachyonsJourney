---
id: T-2091
title: Remove the wormhole flash that never shows
kind: cleanup
status: ready
chapter: ch12
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2070]
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, docs/ACCESSIBILITY.md]
---

## Goal

`WormholeScene` makes its flash with `add.rectangle(..., FLASH_COLOUR, 0)`. The last argument is the fill alpha, and the
drawn alpha is fill alpha times object alpha, so `setAlpha` never shows anything. The Big Bang had the same fault (T-2060).
Decided by the main session: the scene was approved without the flash and is safer without one, so remove the rectangle
and its handling. The game looks the same.

## Acceptance

- [ ] The rectangle, `flashStarts`, `flashed` and the flash imports are gone from `WormholeScene.ts`.
- [ ] The test "flashes once after the heart forms" is replaced by one that fails if the scene adds a full-screen
      rectangle or any other cover that brightens the whole picture.
- [ ] Pictures before, at and just after the heart forms show no visible change.
- [ ] `docs/ACCESSIBILITY.md` no longer lists `WormholeScene` as a user of the flash helpers and no longer calls the
      removal planned.

## Notes / DO NOT

- Do not make the old flash visible.
- Leave the helpers and their tests in `src/core/bigbangBeats.ts`: they are the rule for any new flash.
