---
id: T-0078
title: Wire the player shell in main.ts: settings on boot, pause menu in every scene, docs
kind: feature
status: review
chapter: none
parent: T-0070
size: M
model: sonnet
depends: [T-0072, T-0073, T-0074, T-0076, T-0077]
files: [src/main.ts, src/game/shell.ts, src/game/shell.test.ts, docs/PLAYER-SHELL.md, docs/README.md]
---
## Goal
Connect the pieces once, outside any scene. Read `node_modules/phaser/skills/scenes/SKILL.md` (scene pause/resume, events) first.

`src/game/shell.ts`: `createShell({ doc, win, game, director }): { destroy(): void }`, testable with fakes:
- On create: `applySettings(doc.documentElement, director.state.settings, readOsReducedMotion(win))`; set registry `reducedMotion` (resolved value, the key Title/Story/BigBang already read) and `musicOn`.
- `director.onSettingsChange` and `watchOsReducedMotion` both re-run the above.
- Mount `PauseMenu` on the game's parent element: `onPause` -> `director.pause()`, `onResume` -> `director.resume()`, `onOpenSettings` -> open SettingsPanel wired to `director.updateSettings`, `onExitToTitle` -> `director.exitToTitle()`.
- Hide the Menu button while the Title scene is active and show it otherwise (listen to Title `create`/`shutdown` through `game.scene.getScene(SceneKey.Title).events`, or the Director's running key, whichever is simpler; remove the listeners in `destroy`).
- `destroy()` unsubscribes everything and destroys the menu; `main.ts` calls it on `game.events` `DESTROY`.

`src/main.ts`: SceneRunner gains `pause: (k) => game.scene.pause(k)`, `resume: (k) => game.scene.resume(k)`; call `createShell` after the Director is registered.

Docs (owner wants docs; describe only what exists):
- `docs/PLAYER-SHELL.md`: the settings and where each takes effect (text size via root font-size, high contrast via CSS, reduced motion via registry + root attribute, music flag stored for T-0042), save controls on the Title, the Menu button and what pausing does, chapter replay rules (unlocked after an ending, never changes progress), known limits (a reduced-motion change applies to a running canvas scene from its next start, except PlanetStage).
- `docs/README.md`: one index line linking it.

## Acceptance
- [ ] `shell.test.ts` with a fake game/registry/director, failing before the change: boot applies `data-text-size` and registry `reducedMotion`; a Director settings change re-applies; OS change re-applies; Menu -> `director.pause` once; Exit -> Yes -> `director.exitToTitle`; Menu hidden while Title active; `destroy()` leaves no listeners (fake director listener count back to 0) and no nodes.
- [ ] Human check (`corepack pnpm dev`): in a story beat press Escape, open Settings, choose Huge: the dialogue text grows; Exit to title, Continue returns to the same beat.
- [ ] `corepack pnpm gate` exit 0.

## Notes / DO NOT
- `src/game/shell.ts` may import Phaser types only; it must not start or stop scenes itself (the Director does).
- Do not touch scenes; if one ignores the registry `reducedMotion` key, file a `T-new`.
