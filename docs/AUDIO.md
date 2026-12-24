# Audio

Sound is made in code with Web Audio; there are no audio files and no network calls. Pure recipes and mix maths live in `src/core/audio`; the glue lives in `src/game/audio`.

## SynthHost (`src/game/audio/SynthHost.ts`)

Plays cues and one looping ambient pad at a time (see Chapter pads below). It creates the `AudioContext` only inside `unlock()`. Master gain is capped at `MASTER_CAP` (0.25). `setEnabled(false)` fades master to 0.

## connectSynth (`src/game/audio/connectSynth.ts`)

Called once from `bootGame` (`src/game/boot.ts`), beside the shell.

- Builds one `SynthHost` and stores it in the game registry as `synth`.
- Listens in capture phase on `window` for `pointerdown`, `pointerup`, `keydown` and `touchend`, and calls `unlock()`. The listeners are removed once the context is running, and kept if `resume()` rejects.
- While the page is hidden (`doc.visibilityState === 'hidden'`, when `doc` is passed) a gesture does not call `unlock()`: a tab opened in the background has no context yet, so this guard alone keeps it locked. The first gesture once the page is visible unlocks it and then the listeners go.
- At start and on every Director settings change it calls `setEnabled(!isMuted(settings))` (Sound), `setVolume`, `setEffectsEnabled(effectsOn)` and `setMusicEnabled(musicOn)`. Music off no longer silences effects.
- When `volume` changes, it plays one `click` cue so the player hears the new level, at most once per 120 ms. The synth drops that cue while Sound or Sound effects is off.
- `destroy()` removes the listeners and the settings subscription, then destroys the synth. `boot.ts` calls it on game DESTROY.

When the Director is present it also calls `connectPadRouter` (see Pad router below) and keeps its `destroy()` for teardown.

Scenes never touch the synth; mini-games never call the Director.

## Chapter pads (`src/core/audio/pads.ts`)

`CHAPTER_PADS` is a `Record<ChapterId, PadRecipe>`: one ambient pad per chapter, pure data. Each pad has the id `pad-chNN`, a few sine frequencies, a gain (0.2 unless noted), and `fadeIn` and `fadeOut` of 2 s. A `PadRecipe` is defined in `src/core/audio/recipes.ts`.

| Chapter id                     | Pad id     | Frequencies (Hz)    | Gain |
| ------------------------------ | ---------- | ------------------- | ---- |
| `ch01-she-said-yes`            | `pad-ch01` | 110, 165, 220       | 0.2  |
| `ch02-lost-and-alone`          | `pad-ch02` | 98, 147, 196        | 0.15 |
| `ch03-birth-of-gamma-ray`      | `pad-ch03` | 130.8, 196, 261.6   | 0.2  |
| `ch04-escape-into-the-vacuum`  | `pad-ch04` | 73.4, 110, 146.8    | 0.15 |
| `ch05-goldilocks-zone`         | `pad-ch05` | 146.8, 220, 293.7   | 0.2  |
| `ch06-circle-of-life`          | `pad-ch06` | 164.8, 246.9, 329.6 | 0.2  |
| `ch07-a-planet-called-earth`   | `pad-ch07` | 130.8, 164.8, 196   | 0.2  |
| `ch08-dinosaurs-to-mammals`    | `pad-ch08` | 87.3, 130.8, 174.6  | 0.2  |
| `ch09-smartest-man`            | `pad-ch09` | 123.5, 185, 246.9   | 0.2  |
| `ch10-the-runaway-galaxies`    | `pad-ch10` | 103.8, 155.6, 207.7 | 0.15 |
| `ch11-war-within-the-universe` | `pad-ch11` | 82.4, 123.5, 164.8  | 0.2  |
| `ch12-you-found-me`            | `pad-ch12` | 196, 293.7, 392     | 0.2  |

`PADS` in `recipes.ts` still holds the older single `space` pad.

## Pad router (`src/game/audio/padRouter.ts`)

`connectPadRouter({ director, synth })` subscribes to the Director's `onFlowChange` and returns a `PadRouter` whose `destroy()` unsubscribes (calling it twice is safe). `PadFlowEvent` is a structural copy of the Director's `FlowEvent`, so audio never imports the Director.

| Flow event                       | Pad                                                           |
| -------------------------------- | ------------------------------------------------------------- |
| `{ kind: 'chapter', chapterId }` | `synth.setPad(CHAPTER_PADS[chapterId])`, or `null` if unknown |
| `{ kind: 'title' }`              | `synth.setPad(null)`: fade out                                |
| `{ kind: 'ending' }`             | `synth.setPad(null)`: fade out                                |

The Director emits `chapter` when it enters a chapter it has not yet announced, `title` in `exitToTitle`, and `ending` when progress reaches an ending. `SynthHost.setPad` crossfades to the new pad and does nothing when the pad id is unchanged. The wanted pad is remembered: it starts once the context is unlocked and running, and only while Music is on (`setMusicEnabled`).

## Cue events (`src/core/audio/cueEvents.ts`)

A scene never touches the synth. It emits on `game.events` and `connectCueRouter` (`src/game/audio/cueRouter.ts`) plays the sound.

- `SOUND_CUE_EVENT` (`'sound-cue'`): payload is a cue id string. Outcome cues are `OutcomeCueId`, one of `success`, `fail` and `skip`; `MiniGameScene` emits them for the shared mini-game flow. Big Bang beat ids, wormhole cue ids, `string-note-<i>` ids and `progress-note-<i>` ids travel on the same event.
- `SOUND_CUE_STOP_EVENT` (`'sound-cue-stop'`): no payload. Fades out every voice in the Big Bang group and the wormhole group, so a skip or a scene shutdown does not leave a sound hanging.
- `BIGBANG_CUE_GROUP` (`'bigbang'`): the voice group the router gives to each Big Bang cue, so one stop reaches them all.

To add a sound from a scene:

```ts
this.game.events.emit(SOUND_CUE_EVENT, 'success');
```

`BigBangScene` emits a cue per beat and `SOUND_CUE_STOP_EVENT` when it finishes or shuts down. Cues are dropped while Sound or Sound effects is off, and wait for the first user gesture (unlock).

## Wormhole cues (`src/core/audio/wormholeCue.ts`)

The two sounds of the chapter 12 finale set piece. Pure data: sine tones only, all under `HARMONIC_CEILING_HZ`. Each has `reducedLayers` with a slow attack (at least the reduced-motion floor) and a lower peak. `cueRouter` plays both in the voice group `WORMHOLE_CUE_GROUP` (`'wormhole'`).

| Cue id           | Sound                 | Caption                            |
| ---------------- | --------------------- | ---------------------------------- |
| `wormhole-swell` | Two low, soft tones   | A soft swell as the wormhole glows |
| `wormhole-heart` | A G major chord       | A warm, gentle chord               |

`WormholeScene` emits `wormhole-swell` when it starts and `wormhole-heart` when the heart starts forming (`HEART_START_MS`), each once. In reduced motion the heart is already on screen, so both play at the start of the hold. Skip and shutdown emit `SOUND_CUE_STOP_EVENT`. The natural end does not emit it, but the Director then stops the scene, so shutdown does. It cuts nothing, because both cues have already finished (unless reduced motion was switched on mid-scene, which can end the scene while a cue is still sounding; it then fades out).

## Harmonics (`src/core/audio/harmonics.ts`)

Pure helpers for string notes: no DOM, no `AudioContext`.

- `HARMONIC_CEILING_HZ` is 2000 Hz, the highest frequency a harmonic may have.
- `harmonicFreqs(base, count)` returns `n * base` for n = 1..count and stops at the first value above the ceiling. A `base` or `count` that is not positive gives an empty list.
- `harmonicLayers(base, count, gain = 0.12)` makes one soft sine `ToneLayer` per frequency from `harmonicFreqs`, with gain `gain / (i + 1)` so higher harmonics are quieter, and a gentle envelope (attack 0.15 s, hold 0.2 s, release 0.8 s).

## String notes (`src/core/audio/stringNotes.ts`)

`stringNoteCue(i)` builds the soft string-note recipe for the chapter 12 mini-game: a rising pentatonic base (220 Hz, two octaves, `STRING_NOTE_COUNT` notes) with four quiet harmonics from `harmonicLayers`. `reducedLayers` keeps one harmonic and holds attack at the reduced-motion floor. The caption is "Soft string note".

`cueRouter` plays `string-note-<i>` cues through `stringNoteCue`. `StringGame` (`src/game/minigames/string/StringGame.ts`) emits one `SOUND_CUE_EVENT` with `stringNoteId(i)` for each bead Tachyon reaches, so the notes rise in order along the string. A retry resets the reached count, so the notes start again from the first note.

## Progress notes (`src/core/audio/progressNotes.ts`)

`progressNoteCue(i)` builds a short, soft note for a good move in a mini-game: a rising pentatonic base (261.6 Hz, two octaves, `PROGRESS_NOTE_COUNT` notes) with one quiet harmonic, quieter than the `success` cue. An index below the first note or above the last is clamped. `reducedLayers` keeps one layer at a lower gain and holds attack at the reduced-motion floor. The caption is "Soft rising note".

`cueRouter` plays `progress-note-<i>` cues through `progressNoteCue`; `progressNoteId(i)` builds the id. Three mini-game scenes emit one on `SOUND_CUE_EVENT`, counting from the first note (`i` = 0):

| Game (chapters)                                                            | When a note plays                                                                                      | Which note                                                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Timing (ch06), `src/game/minigames/timing/TimingRingGame.ts`               | Each on-time tap before the winning one                                                                | One step up per on-time tap. Retry keeps the count, so the notes carry on                                    |
| Dodge (ch01, ch11), `src/game/minigames/dodge/DodgeGame.ts`                | On passing 25%, 50% and 75% of the way                                                                 | The first three notes in order. Retry starts them again                                                      |
| Platformer (ch03, ch08), `src/game/minigames/platformer/PlatformerGame.ts` | On each landing on a new ledge (further along than any before), except the last one, which is the goal | Set by the ledge, so a further ledge sounds higher. Retry keeps the best ledge; "Try it easier" starts again |

The winning move plays no progress note, only the `success` cue.

## Settings panel controls (`src/game/ui/SettingsPanel.ts`)

DOM controls, labelled, keyboard reachable and sized with `--ui-scale` (at least 44px): checkboxes "Sound", "Music" and "Sound effects", and a "Volume" range slider (0-100, step 5, visible percentage, `aria-valuetext`). Arrow keys move the slider by 5. When Sound is off, Music, Sound effects and Volume are disabled but keep their values. Each change is reported as a one-field patch; the Director saves it and `connectSynth` applies it live.
