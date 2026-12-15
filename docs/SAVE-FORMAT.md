# Save format

This doc covers the save as stored by `src/core/save.ts` and `src/core/safeStorage.ts`. It is current; the source of truth is `src/core/save.ts` and `SaveState` in `src/story/types.ts`.

## Where it lives

- Key: `tachyons-journey.save` (`SAVE_KEY`). The value is one JSON string.
- `SAVE_VERSION` is `2` (`src/story/types.ts`).
- `save.ts` is pure. Every function takes a `StorageLike` (`getItem`, `setItem`, `removeItem`): `window.localStorage` in the browser, a Map-backed fake in tests.
- `src/game/bootGuard.ts` wraps the real storage with `safeStorage(...)` before the Director sees it.

## Fields (version 2)

| Field               | Type                 | Meaning                                                    |
| ------------------- | -------------------- | ---------------------------------------------------------- |
| `version`           | `2`                  | Always `SAVE_VERSION` after loading                        |
| `chapterId`         | `ChapterId`          | Stable chapter id of the current chapter                   |
| `stepIndex`         | integer, 0 or more   | Step inside that chapter                                   |
| `completedChapters` | `ChapterId[]`        | Finished chapters, no duplicates. The Fact book reads this |
| `ending`            | `EndingId` or `null` | The ending of the current run                              |
| `endingsFound`      | `EndingId[]`         | Every ending seen, in `ENDING_IDS` order (new in v2)       |
| `settings`          | `Settings`           | See below                                                  |

Saves use stable ids, never display numbers. `settings` holds `reducedMotion`, `textSize` (`normal`, `large`, `huge` or `max`, label "Biggest (200 %)"), `soundOn`, `musicOn`, `effectsOn`, `volume` (0 to 1) and `highContrast`. Defaults are `DEFAULT_SETTINGS` in `src/core/contracts.ts`. A fresh save (`newSave()`) starts at the first chapter id, step 0, with nothing completed.

## Loading and migration

`loadSave` reads the key, parses the JSON and calls `migrate`. A missing key, bad JSON, an unusable shape, an unknown or future version, or storage that throws all give `newSave()` (see the settings exception below). Loading never throws.

One exception keeps the player's comfort settings: when the text is valid JSON that `migrate` cannot use (an unknown or future version; for example `{ "version": 99, "settings": { "reducedMotion": true } }`) and it holds a `settings` object, `loadSave` returns `newSave(sanitiseSettings(settings))`. Only settings carry over, never progress (`completedChapters`, chapter, endings), so a reduced-motion player does not get full motion. Unparseable text still gives plain defaults.

When the key holds text that cannot be used (bad JSON, an unusable shape, an unknown or future version), `loadSave` first copies that raw text to the backup key `tachyons-journey.save.unreadable` (`UNREADABLE_KEY`), so the next `writeSave` cannot destroy it. A missing key writes no backup. A newer unreadable save replaces an older backup. If writing the backup throws, the fresh save still loads. Nothing reads the backup back: it is for recovery by hand.

`migrate` looks at `version`:

- `0` (early prototype): `{ version: 0, chapter, step, done, settings? }`. Fields are renamed to the v2 names, `ending` becomes `null`.
- `1`: same names as v2 but no `endingsFound`. The one recorded `ending` becomes `[ending]`, or `[]` if there was none. A v1 save sitting in `ch12-you-found-me` with no ending is moved to step 0, because chapter 12 now opens with the fate choice.
- `2`: read as is, then sanitised.
- Anything else returns `null`, so the caller starts fresh.

## Sanitising

Every migrated field is checked, so a hand-edited or damaged save cannot break play:

- An unknown `chapterId` in a current-version save keeps the progress: `completedChapters`, `ending` and `endingsFound` are sanitised as usual, `chapterId` becomes the first unfinished chapter (the last chapter if all are finished) and `stepIndex` becomes 0. In v0 and v1 saves it still makes the save unusable (fresh start). Unknown ids inside `completedChapters` are dropped and repeats removed.
- `stepIndex` that is not a whole number of 0 or more becomes 0.
- An unknown `ending` becomes `null`. `endingsFound` goes through `sanitiseFound` (`src/core/endingPath.ts`): unknown ids are dropped and the order is fixed to `ENDING_IDS`. The current `ending` is always counted as found.
- `sanitiseSettings` takes each setting separately: a wrong type falls back to its default, `volume` is clamped to 0 to 1, and a missing or odd `settings` object gives `DEFAULT_SETTINGS`. An old save with no `soundOn` and `musicOn: false` meant "all sound off", so it becomes `soundOn: false, musicOn: true`.

## Writing and a full storage

- `writeSave` stores `JSON.stringify(save)` and returns `true`, or `false` if storage is full or blocked. It never throws.
- `clearSave` removes the key and the unreadable-save backup key (so Erase leaves no copy of the old save behind), with the same `true` or `false` result. `Director.eraseSave()` clears the key, then writes a fresh save that keeps the player's settings.
- `hasProgress(save)` is true when the save is not a fresh start (it drives the Continue button).
- `safeStorage(get)` (`src/core/safeStorage.ts`) never throws either. If getting the real storage, or any call on it, throws (private mode, blocked cookies, quota), it switches to an in-memory Map for the rest of the session.

- Save-failure notice (`src/game/ui/SaveWarning.ts`, wired in `src/main.ts`): `saveWarningGetter` wraps the storage that `safeStorage` gets, and `warnOnSaveFailure` wraps the storage itself. The first `getItem`, `setItem` or `removeItem` that throws, or a throw while getting the storage, shows one `role="status"` DOM notice: "Heads up! Your progress can't be saved on this device. You can keep playing." The error is then rethrown, so the `safeStorage` memory fallback still runs. Successful calls show nothing. The notice shows once per page load, even after dismissal; the "Got it" button (at least 44 CSS px) removes it, and it never blocks play. Tests: `src/game/ui/SaveWarning.test.ts`.

So a full or blocked storage never blocks play: progress simply is not kept after the tab closes. Related: [PRIVACY.md](PRIVACY.md) and [NO-GAME-OVER.md](NO-GAME-OVER.md).

## Changing the shape

Bump `SAVE_VERSION`, add a branch to `migrate`, and add a test in `src/core/save.test.ts`.
