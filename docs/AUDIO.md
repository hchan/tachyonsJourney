# Audio

Sound is made in code with Web Audio; there are no audio files and no network calls. Pure recipes and mix maths live in `src/core/audio`; the glue lives in `src/game/audio`.

## SynthHost (`src/game/audio/SynthHost.ts`)

Plays cues and one looping pad. It creates the `AudioContext` only inside `unlock()`. Master gain is capped at `MASTER_CAP` (0.25). `setEnabled(false)` fades master to 0.

## connectSynth (`src/game/audio/connectSynth.ts`)

Called once from `src/main.ts`, beside the shell.

- Builds one `SynthHost` and stores it in the game registry as `synth`.
- Listens in capture phase on `window` for `pointerdown`, `pointerup`, `keydown` and `touchend`, and calls `unlock()`. The listeners are removed once the context is running, and kept if `resume()` rejects.
- At start and on every Director settings change it calls `setEnabled(!isMuted(settings))` (Sound), `setVolume`, `setEffectsEnabled(effectsOn)` and `setMusicEnabled(musicOn)`. Music off no longer silences effects.
- When `volume` changes, it plays one `click` cue so the player hears the new level, at most once per 120 ms. The synth drops that cue while Sound or Sound effects is off.
- `destroy()` removes the listeners and the settings subscription, then destroys the synth. `main.ts` calls it on game DESTROY.

Scenes never touch the synth; mini-games never call the Director.

## Harmonics (`src/core/audio/harmonics.ts`)

Pure helpers for string notes: no DOM, no `AudioContext`.

- `HARMONIC_CEILING_HZ` is 2000 Hz, the highest frequency a harmonic may have.
- `harmonicFreqs(base, count)` returns `n * base` for n = 1..count and stops at the first value above the ceiling. A `base` or `count` that is not positive gives an empty list.
- `harmonicLayers(base, count, gain = 0.12)` makes one soft sine `ToneLayer` per frequency from `harmonicFreqs`, with gain `gain / (i + 1)` so higher harmonics are quieter, and a gentle envelope (attack 0.15 s, hold 0.2 s, release 0.8 s).

## String notes (`src/core/audio/stringNotes.ts`)

`stringNoteCue(i)` builds the soft string-note recipe for the chapter 12 mini-game: a rising pentatonic base (220 Hz, two octaves, `STRING_NOTE_COUNT` notes) with four quiet harmonics from `harmonicLayers`. `reducedLayers` keeps one harmonic and holds attack at the reduced-motion floor. The caption is "Soft string note".

`cueRouter` plays `string-note-<i>` cues through `stringNoteCue`. `StringGame` (`src/game/minigames/string/StringGame.ts`) emits one `SOUND_CUE_EVENT` with `stringNoteId(i)` for each bead Tachyon reaches, so the notes rise in order along the string. A retry resets the reached count, so the notes start again from the first note.

## Settings panel controls (`src/game/ui/SettingsPanel.ts`)

DOM controls, labelled, keyboard reachable and sized with `--ui-scale` (at least 44px): checkboxes "Sound", "Music" and "Sound effects", and a "Volume" range slider (0-100, step 5, visible percentage, `aria-valuetext`). Arrow keys move the slider by 5. When Sound is off, Music, Sound effects and Volume are disabled but keep their values. Each change is reported as a one-field patch; the Director saves it and `connectSynth` applies it live.
