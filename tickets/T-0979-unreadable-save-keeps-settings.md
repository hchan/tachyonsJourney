---
id: T-0979
title: An unreadable save keeps the player's settings
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/save.ts, src/core/save.test.ts, docs/SAVE-FORMAT.md]
---
## Goal
When `migrate()` fails (future or unknown version) on parseable JSON, `loadSave` returns `newSave()` and drops the settings. A reduced-motion player then gets full motion, flashes included. Keep `sanitiseSettings(raw.settings)` when it exists. First check that `newSave()` carries a settings object; if not, report.
## Acceptance
- [ ] New test (fails first): `{version: 99, settings: {reducedMotion: true}}` loads with reducedMotion true.
- [ ] Unparseable text still gives defaults and a backup copy.
- [ ] SAVE-FORMAT.md "Loading and migration" says this.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Keep only settings from an unknown version, never progress fields (`done`, chapter, endings): main-session decision 2026-12-02.
