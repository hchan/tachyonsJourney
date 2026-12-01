---
id: T-0071
title: Core settings model: add highContrast, pure updateSettings, text scale and reduced-motion resolve
kind: feature
status: ready
chapter: none
parent: T-0070
size: M
model: sonnet
depends: [T-0013]
files: [src/story/types.ts, src/core/contracts.ts, src/core/contracts.test.ts, src/core/save.ts, src/core/save.test.ts, src/core/settings.ts, src/core/settings.test.ts]
---
## Goal
`Settings` has `reducedMotion`, `textSize` and `musicOn` (mute) but no high-contrast flag, and nothing pure to change a setting or turn it into something the page can use. Add both, in `src/core` (pure: no phaser, three or DOM).

1. `src/story/types.ts`: add `readonly highContrast: boolean` to `Settings`. Do NOT bump `SAVE_VERSION`: a v1 save without the field still loads (step 3).
2. `src/core/contracts.ts`: `DEFAULT_SETTINGS.highContrast = false`.
3. `src/core/save.ts` `sanitiseSettings`: read `highContrast` (boolean, else default). Also fix the existing slip where a bad `textSize` falls back to the literal `'normal'` instead of `DEFAULT_SETTINGS.textSize`.
4. New `src/core/settings.ts`:
   - `updateSettings(save: SaveState, patch: Partial<Settings>): SaveState`: returns a new save with the patch merged and sanitised (unknown keys and wrong types ignored). Never touches progress fields.
   - `textScale(size: TextSize): number`: `normal` 1, `large` 1.25, `huge` 1.5. Exported constant `TEXT_SCALE`.
   - `resolveReducedMotion(settings: Settings, osPrefersReduced: boolean): boolean`: `settings.reducedMotion || osPrefersReduced` (the OS can only add calm, never remove it).
   - `isMuted(settings): boolean` (`!musicOn`), so callers do not spell the negation.

## Acceptance
- [ ] `settings.test.ts`: `updateSettings` merges one field, ignores `{ textSize: 'giant' }` and `{ chapterId: ... }` (progress unchanged), returns a new object (input not mutated).
- [ ] `settings.test.ts`: `textScale` table; `resolveReducedMotion` truth table (4 rows).
- [ ] `save.test.ts`: a stored v1 save with no `highContrast` loads with `highContrast: false` and its progress intact; `highContrast: 'yes'` loads as `false`; `highContrast: true` round-trips through `writeSave`/`loadSave`. These fail before the change.
- [ ] `contracts.test.ts`: `DEFAULT_SETTINGS.highContrast === false`.
- [ ] `corepack pnpm typecheck`, `lint`, `depcruise`, `test` exit 0.

## Notes / DO NOT
- `types.ts` is a shared file: only this ticket in the epic touches it.
- Fix every compile error the new field causes inside the files listed. If a file outside the list needs the field (a test fixture building `Settings` by hand), file a `T-new` follow-up rather than editing it; prefer spreading `DEFAULT_SETTINGS` so this does not happen.
