---
id: T-0073
title: Apply settings to the page: text size, high contrast and reduced motion via root attributes and CSS
kind: feature
status: draft
chapter: none
parent: T-0070
size: M
model: sonnet
depends: [T-0071]
files: [index.html, src/game/ui/applySettings.ts, src/game/ui/applySettings.test.ts, src/core/contrast.ts, src/core/contrast.test.ts]
---
## Goal
Settings must change what the child sees, in every scene, without each scene knowing about them. Do it once at the document root.

1. `src/game/ui/applySettings.ts`: `applySettings(root: HTMLElement, settings: Settings, osPrefersReduced: boolean): void` sets on `root` (the `<html>` element in the app):
   - `style.fontSize` = `textScale(size) * 100` followed by `%` so every `rem` in the DOM UI scales;
   - `data-text-size`, `data-high-contrast` (`"true"`/`"false"`), `data-reduced-motion` (from `resolveReducedMotion`).
   Also `readOsReducedMotion(win)` (never throws; false when `matchMedia` is missing) and `watchOsReducedMotion(win, fn): () => void` (adds a `change` listener, returns the remover).
2. `index.html` `<style>`: high-contrast rules under `html[data-high-contrast="true"]` for the DOM UI (`section`, `button`, `[role="dialog"]`): black background, white text, yellow (`#ffe14d`) focus outline at least 3px, button borders 2px white. Use `!important` only where it must beat existing inline styles, with a comment saying why. Under `html[data-reduced-motion="true"]`: `*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }`.
3. `src/core/contrast.ts` (pure): `contrastRatio(fgHex, bgHex)` per WCAG 2.x relative luminance, and exported `UI_PALETTE` / `HIGH_CONTRAST_PALETTE` (fg, bg, focus pairs actually used in step 2 and in current scene inline styles such as the Title's `#ffe14d` on black).

## Acceptance
- [ ] `applySettings.test.ts` (jsdom/happy-dom, whichever the repo uses): `huge` gives `fontSize "150%"`; `highContrast` true sets the attribute; OS reduced + setting false gives `data-reduced-motion="true"`; `readOsReducedMotion` returns false with no `matchMedia`; the watcher remover removes the listener. Fails before the change (module missing).
- [ ] `contrast.test.ts`: black/white is 21; every normal pair in `UI_PALETTE` is at least 4.5; every pair in `HIGH_CONTRAST_PALETTE` is at least 7.
- [ ] Human check (`corepack pnpm dev`, devtools: set `data-high-contrast="true"` and `font-size:150%` on `<html>`): Title buttons are larger and black/white with a visible yellow focus ring.
- [ ] `corepack pnpm typecheck`, `lint`, `depcruise`, `test` exit 0.

## Notes / DO NOT
- No calls from scenes and no `main.ts` change here; T-0078 calls `applySettings` on boot and on every change.
- Canvas visuals are out of scope (readable text is DOM already). If a canvas-only cue is found that relies on colour alone, file a `T-new` follow-up.
