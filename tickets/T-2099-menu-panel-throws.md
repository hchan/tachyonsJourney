---
id: T-2099
title: The Menu stays usable when Settings or the Fact Book fails to open
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts, src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts, src/game/ui/FactBookPanel.ts, src/game/ui/FactBookPanel.test.ts]
---

## Goal

`onOpenSettings` and `onOpenFactBook` in `src/game/shell.ts` make the Menu inert, load the panel's code, then open the
panel. A failed load makes the Menu usable again (T-2080). If the code loads but opening the panel throws, nothing does,
so the Menu stays inert and the player is stuck.

## Acceptance

- [ ] Failing-first tests for both panels: when opening throws, the Menu is no longer inert, focus returns to the button
      that was pressed, and pressing it again tries again.
- [ ] A panel that throws while opening removes its own overlay and listeners, then throws the error on.
- [ ] A panel that opens, and a load that fails, behave as before.
- [ ] A late failure after the Menu was closed or the shell destroyed changes nothing.

## Notes / DO NOT

- Do not hide the error: it must still reach the console.
- Use one shared recovery path for the failed load and the failed open.
