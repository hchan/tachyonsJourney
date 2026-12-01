# Audio

Sound is made in code with Web Audio; there are no audio files and no network calls. Pure recipes and mix maths live in `src/core/audio`; the glue lives in `src/game/audio`.

## SynthHost (`src/game/audio/SynthHost.ts`)

Plays cues and one looping pad. It creates the `AudioContext` only inside `unlock()`. Master gain is capped at `MASTER_CAP` (0.25). `setEnabled(false)` fades master to 0.

## connectSynth (`src/game/audio/connectSynth.ts`)

Called once from `src/main.ts`, beside the shell.

- Builds one `SynthHost` and stores it in the game registry as `synth`.
- Listens in capture phase on `window` for `pointerdown`, `pointerup`, `keydown` and `touchend`, and calls `unlock()`. The listeners are removed once the context is running, and kept if `resume()` rejects.
- Calls `setEnabled(!isMuted(settings))` at start and on every Director settings change. Today, `musicOn` off silences all sound (owner question open).
- `destroy()` removes the listeners and the settings subscription, then destroys the synth. `main.ts` calls it on game DESTROY.

Scenes never touch the synth; mini-games never call the Director.
