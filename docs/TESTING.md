# Testing

Covers how to run the tests, where they live and what the docs honesty test checks. Source of truth: `package.json`; status: current.

## Commands

| Command                                | Runs                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `corepack pnpm test`                   | Vitest, then `node --test` on `tools/ci/*.test.ts`, `tools/qa/*.test.ts`, `tools/qa/suites/*.test.ts` and `tools/gpu/*.test.ts` |
| `corepack pnpm exec vitest run <file>` | One Vitest file                                                                                          |
| `corepack pnpm check:post-merge`       | typecheck, lint, test (after each local merge)                                                           |
| `corepack pnpm gate`                   | typecheck, lint, docs:planned, depcruise, scan, test, build, size, glb-budget, no-network (dist scan, last; before any push)          |

## Layout

| Where                       | Runner                        | Notes                                                              |
| --------------------------- | ----------------------------- | ------------------------------------------------------------------ |
| `src/**/*.test.ts`          | Vitest, `environment: 'node'` | The only place Vitest collects from (`vite.config.ts`)             |
| `tools/ci/*.test.ts`        | `node --test`                 | Tests for the CI scripts and the docs honesty test                 |
| `tools/qa/*.test.ts`        | `node --test`                 | Tests for the QA tooling                                           |
| `tools/qa/suites/*.test.ts` | `node --test`                 | Tests for the QA suites (`context-loss.test.ts`, `matrix.test.ts`, `perf.test.ts`, `playthrough.test.ts`, `smoke.test.ts`, `textmax.test.ts`, `title.test.ts`, `trailer.test.ts`, `visual.test.ts`) |
| `tools/gpu/*.test.ts`       | `node --test`                 | Tests for the GPU tooling CLI (`cli.test.ts`, local only)          |

A test placed anywhere else is silently skipped. Scratch output goes in `~/.scratch/`.

## Mini-game contract test

`src/game/minigames/allGames.contract.test.ts` runs every mapped mini-game through the same
lifecycle: start, two misses, Skip, shutdown, start again, shutdown, then `init` twice with no
shutdown, and a final shutdown. After that it asserts no key, pointer, window, scene-event or DOM
leftovers. `reinit()` on the scene harness (`testing/sceneHarness.ts`) runs `init` again without
shutdown or `create`. Two deliberately leaky stub scenes prove the check fails.

The scene harness stands in for the child's Keep going press: reading `h.results` or
`h.finishEvents` first calls the scene's `keepGoing()`. Pass `holdWin: true` to
`createSceneHarness` to look at a held win.

More guard tests sit beside it. Each runs over every scene in `MINIGAME_SCENES` unless it
says otherwise, and the first three also run their checker on deliberately broken stub scenes
so a check that stops catching anything goes red.

- `src/story/scienceNoteLinks.test.ts` (T-1752) checks that each fact or tip id in `scienceNoteLinks` exists in the chapter registry, each `SN-NNN` has a row in `docs/SCIENCE-NOTES.md`, and the row tier equals the fact or tip tag. Every chapter fact (T-1763) and every tip (T-1764) must be linked, so one with no row fails the test. It also feeds the checker a bad fact id, a missing row and a tier mismatch.
- `src/game/minigames/hintButton.contract.test.ts` (T-1146, T-1151) drives the Hint button by keyboard only, with and without reduced motion. The button is present, visible and named before any miss. Enter shows the hint and reports nothing. Enter again, or Enter on Close, hides the hint and puts focus back on Hint. `failedAttempts` stays 0. Stubs: a scene with no Hint button, and a Close that does not refocus Hint.
- `src/game/minigames/skipKeyboard.contract.test.ts` (T-1147, T-1151) misses twice, then presses Enter on the focused Skip with 5 auto-repeats. Exactly one `skipped` result (with `failedAttempts` 2) and one Skip click must result; a single Enter must do the same. Stubs: a scene that never offers Skip, a Skip that does not swallow repeats, and a Skip that reports a result on every click.
- `src/game/minigames/heldKey.contract.test.ts` (T-1150) checks that one key press and one press plus 5 repeats leave the same screen text, reports and sound cues, for the focused control as built and with nothing focused. Confirm, fire and answer keys act once per press; movement keys that may repeat are on a per-game `ALLOWED_HELD` list, each with a reason. It also checks that `KEYS` covers the Mini-games table in `docs/KEYBOARD.md`. Stub: a scene that answers on every repeat.
- `src/game/minigames/heldRelease.contract.test.ts` (T-1589) holds a steering key in the Dodge, String, Platformer and Zone games, then loses focus (game blur, scene pause or a hidden tab) and steps 500 ms: the position must match a run with no key pressed. It also checks the release listeners are gone after shutdown. Scene sleep is not wired (no mini-game is ever slept). Stub: a game that keeps its held flag through a blur.
- `src/game/minigames/heldAcrossStart.contract.test.ts` (T-1718) holds a key, or a pointer down, in the Dodge game, shuts the scene down without a key-up or pointer-up, starts it again and steps 500 ms: the ship must not move (a bare pointer move must not drag). Stub: shutdown that leaves the held flags set.
- `src/game/minigames/replayState.contract.test.ts` (T-1721) runs every id in `MINIGAME_SCENES`: it presses every bound key (keydown only, Phaser and window) and puts a pointer down, shuts down without releasing, starts again and steps 500 ms. The screen and the scene's plain fields must match a control run that released everything before shutdown. A `KNOWN` list (empty today) holds games that still keep held input, each needing a comment and a followup, and must still fail. Checked by removing the base `releaseHeldInput` call: both Dodge ids go red.
- `src/game/minigames/pointerOnly.contract.test.ts` (T-1157, T-1159) scans non-test `src` files for mouse-only or touch-only listeners (`mousedown`, `ontouchstart` and the like), so input goes through pointer events, click or keys. One allowlisted file, `game/audio/connectSynth.ts`, needs a reason and must still contain a hit. It has no scene stub; its self check runs the regex on sample lines.
- `src/core/journeySummary.test.ts` (T-1733) checks one journey row per chapter in registry order with its calendar date or null, and the completed filter.
- `src/game/ui/JourneyCard.test.ts` (T-1733) checks the card's heading, list, focused Close button, Escape, and that destroy leaves no nodes or listeners.
- `src/game/ui/hitTarget.contract.test.ts` (T-1156, T-1159) counts DOM buttons made in `src/game` (`createElement('button')` or `<button`) after stripping comments, and requires at least as many 44px sizing sites (a `min-height` of `HIT`-based or 44px and up, or a call to `sized(el)`). Its allowlist is empty today; an entry would need a reason. Its self check counts sample strings.
- `src/game/scenes/setpieces/BigBangScene.flashRate.test.ts` (T-1145, T-2060) steps the Big Bang scene for 16 s (10 ms steps below 2 s, 16 ms steps after) and measures what is drawn (sky, clumps, sparks, Tachyon), not flash starts. With full motion the sky, clumps and sparks brighten once, over 450 ms from black, and the sparks come in one burst that is never red. With reduced motion the sky and clumps brighten once, over 1200 ms, and there are no sparks. Repeated bangs draw nothing extra, and the beat list asks for at most 3 bang cues in any 1000 ms window. Tachyon arrives once and only grows; with reduced motion he fades in over 1200 ms. Reduced motion turned on mid-scene freezes the sparks and fades them out, and holds Tachyon still while he fades.
- `src/game/ui/indexCss.test.ts` (T-1155, T-1158) reads the CSS in `index.html` and checks the rules that cannot be tested in a scene: 44px privacy link and dialog buttons, sticky dialog actions, dialogs scaled by `--ui-scale`, the `.ui-root` base rule ignoring pointer events, a visible `:focus-visible` ring, no outline removed without a replacement, high contrast for `.sound-caption`, a viewport meta that covers notches but keeps user zoom, and `#game` keeping pinch-zoom while only its canvas blocks touch gestures.

The remaining contract tests in `src/game/minigames/`, one line each:

- `src/game/minigames/a11y.contract.test.ts`: Fixed list of the fourteen games: after `build()` there is exactly one `aria-live="polite"` region, every button has an accessible name, and a control holds focus.
- `src/game/minigames/castGlyph.test.ts` (T-1749): records every drawing call of `drawCastGlyph` on a fake Graphics (each call with the fill style in force) and asserts on those calls directly: the body and its shading, one or two eyes, blush and acorn only when the look says so, the bow tie, Helen's veil, and Molly's ears, muzzle and fade. It uses no inline snapshots; it guards the drawing's shape through refactors.
- `src/game/minigames/afterFinish.contract.test.ts`: Once a game is finished, a late `missed()`, `retry()` or `tryEasier()` does nothing: no panel, Hint or sound cue, one result, difficulty unchanged. A win moves focus to Keep going and an `unavailable()` finish to the mission line, and Skip does not leave focus on a hidden element.
- `src/game/minigames/ariaKeyshortcuts.contract.test.ts`: A game that binds a key that also has an on-screen button names that key on the button, also after shutdown then create.
- `src/game/minigames/finishOnce.contract.test.ts`: After Skip, a second Skip, Try again and another miss still give exactly one result and one finish event.
- `src/game/minigames/frameMotion.contract.test.ts`: Per-frame motion (`update()`) honours reduced motion; each scene has a probe row or a reasoned exemption.
- `src/game/minigames/gentleMode.contract.test.ts` (T-1561): Source-level check that every scene class in `MINIGAME_SCENES` reads `init.difficulty` (or `miniInit.difficulty`, comments ignored), so "Try it easier" changes something. Its `EXEMPT` list (empty today) needs a one-line reason per scene. A planted scene that ignores difficulty must fail.
- `src/game/minigames/freeFirstMiss.contract.test.ts`: In a game with a free first miss, the first miss only shows a hint (no fail cue, panel or result); the second miss counts. The free miss returns after Retry and after a shutdown-then-create restart.
- `src/game/minigames/highContrast.contract.test.ts` (T-2001): Switches `data-high-contrast` under a running game, with a fake observer, both ways, for every game that draws its own high-contrast picture (a test reads the folders, so a new one must join the list). The canvas drawing changes and matches a game built in that mode; progress, text, focus and the one live region are kept; nothing is watching or left over after shutdown; a restart matches a fresh game. A stub with no hook and a stub that leaks on each switch must fail. `KNOWN_GAPS` is empty today. DOM styling of cards is left to each game's own tests.
- `src/game/minigames/howToPlay.contract.test.ts` (T-1570): Every game id in `MINIGAME_SCENES`, run with its chapter's real spec, shows `spec.howToPlay` as visible text right after `create()`. A stub scene that builds nothing must fail. `EXEMPT` is empty today; an exempt game must still fail the check, so remove its entry once fixed.
- `src/game/minigames/inlineText.contract.test.ts` (T-1712): Scans every `src/game/minigames/*/*Game.ts` for a `say(` or `textContent =` whose argument is a string literal starting with a capital letter (an inline sentence that belongs in `src/story/miniGameLines.ts`). The `PENDING` list of files still to move is empty (T-1713 emptied it), and a second test checks that `PENDING` names only files that exist.
- `src/game/minigames/intro.contract.test.ts` (T-1603): Its `INTRO_GAMES` list covers every mapped game id. Each of those games shows `spec.intro` as visible DOM text with `data-mini-intro`, before the howToPlay line, and adds no empty intro node when the spec has none.
- `src/game/minigames/keepGoing.contract.test.ts` (T-1846): every mini-game holds a win until a proper press on Keep going (at least 800 ms after the win; held keys ignored; no timer moves on). Quitting or re-init drops the held win, and Skip still reports at once.
- `src/game/minigames/keyboardWin.contract.test.ts`: Every mini-game can be won with the keyboard alone: a key script per scene, or an exemption with a ticket id.
- `src/game/minigames/kindWords.contract.test.ts`: Scans scene source strings under `src/game/minigames` and `ResultScene.ts` for shame words; a hit goes in `ALLOWED` with a reason.
- `src/game/minigames/lateResult.contract.test.ts`: After a mid-game shutdown nothing is reported from a timer, a key or a listener left on the shared game event bus.
- `src/game/minigames/longFrame.contract.test.ts`: A tab returning after 10 s (one long frame plus a clock jump) counts no miss, opens no panel and reports no result; exemptions carry a ticket id.
- `src/game/minigames/midPlayTeardown.contract.test.ts`: Shuts every scene down in the middle of play and checks no listener, DOM node, timer or tween is left.
- `src/game/minigames/panelOpenInput.contract.test.ts`: After a miss the attempt panel stays open against keys and other input, for every scene in `MINIGAME_SCENES`.
- `src/game/minigames/panelOpenPointer.contract.test.ts`: Same panel-open rule for pointer and frame input, including Dodge (ch01.game, ch11.game), which has no buttons.
- `src/game/minigames/realSpec.contract.test.ts`: Runs each game id with the spec its chapter really declares; a miss shows that chapter's own hint.
- `src/game/minigames/reducedMotion.contract.test.ts`: Reduced-motion contract for every `MINIGAME_SCENES` id, with a per-scene-class trigger table (tweens).
- `src/game/minigames/retryLive.contract.test.ts`: After a miss and Try again, input is live again, for every scene in `MINIGAME_SCENES`.
- `src/game/minigames/variantCoverage.contract.test.ts`: A scene that serves more than one chapter has each of those chapters mentioned in its own test files.
- `src/game/minigames/winSparkle.contract.test.ts`: Every mapped game win shows the gentle sparkle exactly once, and a win after one miss closes the panel and, once released by Keep going, reports `failedAttempts` 1.

## Story structure lint

`src/story/structure.test.ts` (T-1203, T-1204, T-1206) exports `structureProblems(chapters, bonusIds)`, which returns every structural problem in a chapter list as a stable string. It checks:

1. Beat ids are unique within a chapter, and fact ids are unique across all chapters.
2. No unused content: every beat is named by a `story` step, every fact by a `facts` step.
3. Every main `miniGame` is named by a `minigame` step, except in a chapter with status `placeholder`.
4. Every spec in `extraMiniGames` is either named by a `minigame` step or listed in the bonus games (`bonusGames` in `src/core/bonusGames.ts`).
5. A spec tip carries one of the three fact tags: `established`, `best-idea` or `what-if`.

The test proves each rule on fixture chapters, then runs the lint on the real `CHAPTERS`. A `KNOWN_PROBLEMS` map (a `Map<string, string>`, empty today) holds problems in real data that are waiting on the owner; an entry needs a reason and the test fails once the problem is fixed, so the map shrinks. `bonusIds` is an optional second argument; it defaults to the bonus games from `bonusGames`. Setpiece and choice ids are not checked here; `src/game/storyStepRefs.test.ts` (T-1203) checks that each `setpieceId` is a key of `SETPIECE_SCENES` (or the default `bigbang`) and that each `choiceId` is in its `KNOWN_CHOICE_IDS` list (`ending-fate` today).

## Story data checks

Each story rule and the test that enforces it. The shapes differ: `emptyText`, `hints` and `kindCopy` keep a `KNOWN` string array, `idHygiene` a `KNOWN` set, `miniGameCopy` a `KNOWN_FAILURES` record of game id to rule names, `structure` the `KNOWN_PROBLEMS` map. All are empty today and only shrink: an entry must still fail. `storyStepRefs` has no such list; its `KNOWN_CHOICE_IDS` is the list of valid choice ids.

| Rule | Test |
|---|---|
| Fact tags: see [Story structure lint](#story-structure-lint) | `src/story/structure.test.ts` |
| Ids: see [Story structure lint](#story-structure-lint) | `src/story/structure.test.ts` |
| Ids: beat ids unique across all chapters, no tip id equals a fact id, every id matches `^[a-z0-9][a-z0-9.-]*$` | `src/story/chapters/idHygiene.test.ts` |
| Resolution: see [Story structure lint](#story-structure-lint) | `src/story/structure.test.ts` |
| Resolution: each `setpieceId` is a key of `SETPIECE_SCENES` (or `bigbang`) and each `choiceId` is in `KNOWN_CHOICE_IDS` | `src/game/storyStepRefs.test.ts` |
| Hints: present for every chapter, extra game and ch10; not blank, distinct from `howToPlay`, at most 30 words, with a "try again" cue (no shame-word check here) | `src/story/chapters/hints.test.ts` |
| Mini-game copy: mission, `howToPlay` and hint not empty; hint not equal to `howToPlay`, at most 30 words, no shaming word | `src/story/miniGameCopy.test.ts` |
| Blank text: no blank title, era, topic, line, fact or tip, and no beat without lines | `src/story/chapters/emptyText.test.ts` |
| Shame words: none in win lines, fusion and zone lines, endings, string memories (empty today), cosmic calendar events and future, or fate questions (identifier keys skipped) | `src/story/kindCopy.test.ts`, using `SHAMING_WORDS` from `src/core/kindWords.ts` |

`kindCopy.test.ts` covers the data that `miniGameCopy.test.ts` does not reach, and most tests prove their rule on a planted bad sample (`emptyText`, `idHygiene`, `miniGameCopy`, `structure`, `storyStepRefs` and `kindCopy` do; `hints.test.ts` has no planted case).

## Docs honesty test

`tools/ci/docs-links.test.ts` reads every `docs/**/*.md` outside code fences and checks:

1. Every link in the index resolves, and every doc (except ADRs, which `adr/README.md` lists) is linked from the index.
2. Every relative link in every doc resolves.
3. A backticked path that starts with a top-level directory exists (a `.ts` or `/index.ts` suffix is allowed).
4. A `pnpm` script named in a doc exists in `package.json`.
5. No IPv4 address and no user-at-host string appears.
6. [REPO-MAP.md](REPO-MAP.md) names every top-level directory.
7. Docs, `README.md` and `CLAUDE.md` cite no concrete `tickets/T-new-<slug>` placeholder (landing renumbers those files but never rewrites docs; the generic forms `T-new-<slug>` and `T-new-*` are allowed).

`corepack pnpm docs:planned` (`tools/ci/docs-planned.ts`, part of `gate`) fails if a doc line says `(planned)` next to a ticket id whose ticket is done. It only warns (`docs-planned: warn: ... dropped`, exit code unchanged) when the ticket is dropped.

`tools/ci/size-check.ts` (the `size` script in `gate`) prints the size of each chunk. It has no limits (T-1879) and fails only when there is no build.

A line containing the word `planned` is exempt from checks 2 to 4. The list of known broken paths in the test file (`knownBroken`) is the only other exemption; it is empty today and must stay empty.

## QA key presses

`press()` and `keyEvent()` in `tools/qa/helpers.ts` dispatch DOM `KeyboardEvent`s through `Runtime.evaluate` (on the focused element, bubbling to `document` and `window`, with key, code and keyCode set). Phaser's keyboard plugin listens on `window` and reads `keyCode`, and the DOM panels listen on `document` or an element, so both receive them. `Input.dispatchKeyEvent` is only used with the explicit `{ trusted: true }` option, because a key the page does not `preventDefault` makes Chrome play the system alert beep (NSBeep) on macOS. `tools/qa/helpers.test.ts` checks the default with a fake CDP.

## QA context loss

`node tools/qa/run.ts context-loss` (with a `VITE_E2E=1` build, which the runner makes in its out dir) loses and restores the WebGL context in a real headless Chrome through `WEBGL_lose_context`. The Node tests count `renderer.info.memory` with a fake renderer; only a real browser shows that three's own restore listener runs before ours. The suite reads memory at Title, calls `loseContext()` (the back canvas must hide), `restoreContext()` (it must show again and issue draw calls, with one WebGL context), then enters a chapter, exits to Title and checks memory is back at the first reading. Keys are DOM `KeyboardEvent`s, as above. Suite: `tools/qa/suites/context-loss.ts`.

## QA play suite

`node tools/qa/run.ts play` (`tools/qa/suites/playthrough.ts`) plays the whole game through the DOM and CDP: Title cycles, every chapter, each mini-game failed on purpose until Skip shows, and a stuck screen reported after 120 s. Which games have a bot (all but spin, barcode, fossil, kitchen and dodge), the click for each screen kind and the stuck rule are in [qa/PLAY-BOT.md](qa/PLAY-BOT.md). If a game is won along the way, the bot presses Keep going after 0.9 s.

## QA browser: the GPU PC or the laptop

`node tools/qa/run.ts <suite>... [--local | --remote]` (`tools/qa/run.ts`, `tools/qa/remote.ts`) picks where the browser runs. The suites are the same either way. `--local` and `--remote` together are a usage error (exit 2).

| Mode           | Browser                           | When it applies                                                                                                                                             |
| -------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auto (no flag) | The GPU PC, else the laptop       | The default. The PC is tried first; any failure, including an unresponsive page, falls back to the laptop (reasons below).                                  |
| `--local`      | Laptop Chrome with `vite preview` | No PC use at all. Use it when the PC is not set up or you want the software renderer.                                                                       |
| `--remote`     | The GPU PC only                   | Never falls back: a PC failure, an unresponsive page, a dropped connection, a missing config, a software renderer or a non-NVIDIA GPU is an error (exit 2). |

The build always goes to `<out>/dist` (`--out`, default under `~/.scratch/qa/`), because the PC serves a production build. The `play`, `context-loss`, `matrix` and `perf` suites get a `VITE_E2E=1` build (they need `window.__tjProbe`); `smoke`, `visual`, `textmax`, `textmax-small`, `title` and `trailer` do not. `title` loads the Title screen with a finished save in several windows (some short, some narrow) at normal and largest text, checks that the heading and every button are whole and hittable once scrolled to, and checks that the screen does not scroll at normal text (see [UI-SCALE.md](UI-SCALE.md)). `textmax` checks the panels and then every mini-game at the largest text size for overlapping or unreachable controls (see [UI-SCALE.md](UI-SCALE.md)). `textmax-small` does the mini-game part at 640x360 and 900x506, adding the hint-open and after-win states. A finding with no entry in the list of ticketed failures (`KNOWN`) fails the run; `--shots` saves a screenshot of every state, not only the failing ones. `--dist <dir>` serves an existing build instead of building (it must have the same `VITE_BASE` and `VITE_E2E` the suites need). `--base <path>` builds and serves under that Vite base, such as `/tachyonsJourney/` (needs `--local`; the PC serves at `/`). `smoke` loads the Title scene and fails on any page error, `console.error`, off-origin request or HTTP 4xx/5xx; under `--base` it also fetches `<base>privacy.html` (5 second timeout; a network error or timeout is reported as a problem, not thrown). The origin match is exact: a request to port 41730 does not pass as 4173. On the laptop, `vite preview` serves the same folder. The PC path is set up through the gitignored `local.json` in `tools/gpu`; see [art/GPU-TRANSPORT.md](art/GPU-TRANSPORT.md) section 9. With no config at all, auto mode runs on the laptop and prints no reason.

### `--debug`

`qa --debug` keeps evidence of what the remote browser was doing, in `<out>/debug/` (nothing changes without the flag):

- `targets.json`: the `/json/list` target types and URLs, written at each connect.
- `probe.json`: a timestamp for each `Runtime.evaluate("1")` probe try. `ok` is false when the page never answered by the deadline.
- `session.log`: the last 200 lines of the PC browser's log. Chrome runs with `--enable-logging=stderr`, and the PC script echoes the lines as `TJ_LOG` before it removes the run folder (no new files stay on the PC). The Mac side strips the prefix, passes them through `redact()` and saves them when the session closes.

### The `browser:` line

`qa` prints one line before the suites run:

- `browser: pc` when the PC browser started and its WebGL renderer is a real GPU.
- `browser: local` with no config, or with `--local`.
- `browser: local (fallback: <reason>)` when auto mode tried the PC and fell back.
- `browser: local (fallback: <reason>, <detail>)` when the PC also said why, for example `browser: local (fallback: PC_BUSY, PC busy: gpu 85% > 30%)`.

Fallback reasons (a short code, never a host): `PC_BUSY` (the GPU-lane lock, the GPU guard (utilisation at most 30 %, free VRAM at least 2048 MiB; CPU load only as a fallback when the PC has no `nvidia-smi`; browser QA also refuses a 1-minute load above 0.75 of the PC's cores, reported as `cpu load N of M cores`, and art jobs do not) or the memory guard timed out), `QUIET_HOURS` (the PC is reserved overnight: no runs, QA or art, from 23:00 until 07:00; the owner removed the earlier 22:30 QA cutoff on 2026-12-20), `UNREACHABLE`, `TIMEOUT`, `CHROME_FAILED` (Chrome or the upload did not start, or the page did not answer a `Runtime.evaluate` probe before the deadline: 60 s on the PC, 10 s on the laptop, tried every 5 s with a new connection each time), `SOFTWARE_RENDERER` (the PC browser reports SwiftShader, llvmpipe, Basic Render or WARP), `wrong GPU: <renderer>` (the PC browser's WebGL renderer does not name NVIDIA, for example the integrated AMD GPU; the launcher sets `MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA` so the RTX card is chosen), a config error code such as `BAD_CONFIG`, and `DROPPED`. `DROPPED` means the PC connection died during the suites: in auto mode `qa` closes the PC browser, prints a second `browser:` line and reruns the whole suite list once on the laptop. `PAGE_UNRESPONSIVE` (an auto-mode fallback, shown as `browser: local (fallback)` in the report) is the same rerun after the page never answered. With `--remote` neither happens: the run fails with exit 2.

### report.json fields

`report.json` in the out dir holds `url`, `results` and these browser fields:

| Field            | Meaning                                                                                                                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `browserHost`    | `pc` or `local`                                                                                                                                                                                                                 |
| `fallbackReason` | Present only on a laptop run that followed a PC attempt; one of the codes above                                                                                                                                                 |
| `fallbackDetail` | Present only with `fallbackReason` when the PC gave a detail line, such as `PC busy: gpu 85% > 30%`, `PC busy: vram free 900 MiB < 2048 MiB`, `PC busy: memory <kB> kB < 4194304 kB` or `PC busy: GPU lane held by another job` |
| `pageReadyMs`    | Milliseconds from the first connect until the page answered its first probe (the PC cold start is slow)                                                                                                                         |
| `webglRenderer`  | The `UNMASKED_RENDERER_WEBGL` string read over CDP; absent if it could not be read                                                                                                                                              |

### Failure report

A run that exits 2 (build, browser start, renderer check or a suite that throws) still writes `report.json` in the out dir, so a failed run leaves evidence. It holds:

| Field       | Meaning                                                                                                                     |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ok`        | Always `false`                                                                                                              |
| `stage`     | `build`, `acquire`, `renderer` or `suite:<name>`: where the run stopped                                                     |
| `errorCode` | A short code such as `CHROME_FAILED` or `NOT_SET_UP`; `BUILD_FAILED` for a failed build; `ERROR` when the error has no code |
| `error`     | The error message, redacted (no host, address, user, alias or key path)                                                     |
| `lastProbe` | Only when the page never answered: what the last probe try hit, `refused`, `wrong-target`, `timeout` or `unknown`           |
| `mode`      | The requested mode: `auto`, `local` or `remote`                                                                             |
| `results`   | Suite results finished before the failure (empty when it failed earlier)                                                    |

With `--remote` a page that never answers is reported as `stage: renderer`, `errorCode: CHROME_FAILED`, and the `error` text ends with `Last try: <kind>.`. A socket that connects after the probe deadline is closed, so a failed probe leaves no connection open. The unit tests use fakes only.

The remote smoke suite passed on the PC's GPU on 2026-12-01 (13:01 and 13:20). The unit tests use fakes only (`tools/qa/remote.test.ts`, `tools/qa/remote-chrome.test.ts`).
