---
id: T-2087
title: Remove the empty font list from the asset manifest
kind: task
status: ready
chapter: none
parent: T-1933
priority: low
size: S
model: haiku
depends: [T-2065]
files: [src/game/assets.ts, src/game/assets.test.ts]
---

## Goal

T-2065 removed the script font. `FONTS` and `FONT_KEYS` in `src/game/assets.ts` are now empty and only
`src/game/assets.test.ts` reads them; that test was outside T-2065's files, so they stayed.

## Acceptance

- [ ] `grep -rnE '\b(FONTS|FONT_KEYS)\b' src` finds nothing.
- [ ] The other manifest tests still pass, and `allAssetPaths()` returns the same paths as before.

## Notes / DO NOT

- Do not delete the test file or loosen its other tests.
