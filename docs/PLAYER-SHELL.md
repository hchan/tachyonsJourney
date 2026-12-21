# Player shell

The player shell is the code that sits outside every scene: settings, the Menu button and pause. It is wired once in `src/game/boot.ts` (called from `src/main.ts`) through `createShell` (`src/game/shell.ts`). The shell never starts or stops scenes; the Director does.

## Settings

Settings are saved with the game and changed through `Director.updateSettings`. The Director writes the save to storage first (unless `persist: false`), then calls each settings listener; a listener that throws is caught, so the others still run. On boot, and after every change, the shell re-applies them (`src/game/ui/applySettings.ts`).

| Setting | Where it takes effect |
|---|---|
| Text size (normal, large, huge, max "Biggest (200 %)") | Root element `font-size` (100%, 125%, 150%, 200% by `TEXT_SCALE` in `src/core/save.ts`) and `data-text-size`. DOM text uses rem units, so it follows. |
| High contrast | Root attribute `data-high-contrast`, used by CSS. |
| Less motion | Root attribute `data-reduced-motion` and the registry key `reducedMotion`. The value is the setting OR the OS `prefers-reduced-motion`. |
| Music | Stored as registry key `musicOn`. `connectSynth` passes it to `synth.setMusicEnabled`. |
| Sound | Master switch (`soundOn`). `connectSynth` mutes or unmutes the synth with it. |
| Effects | `effectsOn`: `connectSynth` passes it to `synth.setEffectsEnabled`. |
| Volume | 0 to 1: `connectSynth` passes it to `synth.setVolume`, then plays one click so the new level is heard. |

An OS reduced-motion change re-applies everything while the game runs.

## Save controls on the Title

Continue (when a save exists), New game (asks before replacing progress), Chapters, Settings and Erase save (asks first). Erase and New game keep the player's settings.

## Menu button and pausing

The Menu button is fixed at the top right of every scene except the Title. Escape or P also opens it. Opening it calls `Director.pause()`, which pauses the running scene (`game.scene.pause`); Resume or Escape calls `Director.resume()`. The dialog offers Resume, Settings and Exit to title. Exit asks first, then calls `Director.exitToTitle()`; progress stays at the start of the current step, so Continue returns to that beat. Settings opens the settings panel; a change applies at once.

## Chapter replay

The Chapters list on the Title unlocks chapters after an ending. Replaying a chapter runs it from its first step, then returns to the Title. It never changes saved progress.

## Known limits

- A reduced-motion change applies live on the Title: the planet (`PlanetStage.setReducedMotion`) and the title pulse follow the setting or the OS preference at once. A running chapter canvas scene still picks it up from its next start.
- The in-browser check (Escape, Settings, Huge, Exit to title, Continue) is a human check.
