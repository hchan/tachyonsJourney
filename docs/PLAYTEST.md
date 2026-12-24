# Playtest and QA runbook

Covers the automated browser QA suites, the safety rules for the browser they use, where output goes, how to refresh baselines, a manual device pass and a kid playtest script. Source of truth: `tools/qa/run.ts`; status: current, except items marked (planned).

## Browser safety rules

- The runner launches its OWN headless Chrome: own throwaway profile, `--remote-debugging-port=0`, `--mute-audio`, `--autoplay-policy=user-gesture-required`.
- It never attaches to an existing browser, and never touches the owner's browser. Ignore any Chrome you did not start.
- It kills only the PID it started. Do not `pkill` Chrome or vite.
- Output goes under `~/.scratch/`, never `/tmp`.
- QA makes no network requests beyond its own local preview server; the smoke suite fails on any off-origin request.
- No host, user, key or address appears in this repo or in the runner's output. The PC is reached through an ssh alias held outside the repo (see `tools/gpu/config.ts`).

## Running a suite

`corepack pnpm qa <suite>... [--local | --remote] [--base <path>] [--dist <dir>] [--chrome <path>] [--out <dir>] [--update] [--debug] [--shots]`

Exit 0 means every suite is green, 1 means a suite failed, 2 means a usage or setup error. The runner builds into `<out>/dist` first, then runs the suites in order.

| Suite        | Command                                 | Checks                                                                                                                              |
| ------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| smoke        | `corepack pnpm qa smoke --local`        | Title loads; no page error, `console.error`, off-origin request or HTTP error; saves `smoke-title.png`                              |
| visual       | `corepack pnpm qa visual --local`       | Still screens against PNG baselines, reduced motion emulated, back canvas masked                                                    |
| play         | `corepack pnpm qa play --local`         | Playthrough: 20 Title enter/exit cycles (one WebGL context, flat memory), then the story flow                                       |
| context-loss | `corepack pnpm qa context-loss --local` | WebGL context loss and restore; memory returns to baseline                                                                          |
| matrix       | `corepack pnpm qa matrix --local`       | Two-canvas alignment, buffer size, overlays and 44 px buttons at 12 sizes (layout only, see [qa/resolutions.md](qa/resolutions.md)) |
| perf         | `corepack pnpm qa perf --local`         | Frame time p50/p95, draw calls and memory at Title and each set piece; record only (see [PERFORMANCE.md](PERFORMANCE.md))           |
| textmax      | `corepack pnpm qa textmax --local`      | At Text size 200 % each panel fits the viewport or scrolls to its buttons (see [UI-SCALE.md](UI-SCALE.md))                          |
| textmax-small | `corepack pnpm qa textmax-small --local` | At Text size 200 % in 640x360 and 900x506, no mini-game text or button is under another, also with the hint open and after a win |
| title        | `corepack pnpm qa title --local`        | Title with a finished save in several windows (some short, some narrow), normal and largest text: heading and buttons whole and hittable once scrolled to; at normal text the screen must not scroll; screenshots in `<out>/title/` |
| trailer      | `corepack pnpm qa trailer --local`      | Title's "Watch the trailer": skip, play to the end, skip under reduced motion; focus returns to the button; screenshots in `<out>/trailer/` |

Several suites can run in one go: `corepack pnpm qa smoke visual --local`. The `play`, `context-loss`, `matrix` and `perf` suites get a `VITE_E2E=1` build, which exposes the `window.__tjProbe` test hook.

### Base path

`--base <path>` builds with `VITE_BASE=<path>` and serves and opens the page under it, for example `corepack pnpm qa smoke --local --base /tachyonsJourney/` (the GitHub Pages path). It needs `--local`, because the GPU PC serves its build at `/`. The smoke suite then also fetches `<base>privacy.html` and expects 200; a failure is prefixed `--base:`.

`--dist <dir>` serves an existing build (it must contain `index.html`) instead of building into `<out>/dist`, so a workflow can smoke the exact `dist` it uploads: `corepack pnpm qa smoke --local --base /tachyonsJourney/ --dist dist`. Build it with the same `VITE_BASE` (and `VITE_E2E=1` for the play, context-loss, matrix and perf suites). Without `--dist` the runner builds as before.

### Play suite flags

| Flag                             | Meaning                                   |
| -------------------------------- | ----------------------------------------- |
| `--reduced`                      | Emulate `prefers-reduced-motion: reduce`  |
| `--seed-save <chapterId>:<step>` | Start from a seeded save                  |
| `--cycles <n>`                   | Title enter/exit cycles (default 20)      |
| `--max-ms <n>`                   | Time budget for the run (default 1200000) |

Example: `corepack pnpm qa play --reduced --local`.

`--shots` (`textmax` and `textmax-small`) saves a screenshot of every state they check, so a passing run can be looked over; a failing state is saved without it. Example: `corepack pnpm qa textmax-small --local --shots`.

`--debug` (any suite) writes `<out>/debug/` with the targets, probe tries and the PC browser log, to diagnose a failed `--remote` run.

### Interrupting a run

SIGINT exits 130 and SIGTERM exits 143. The runner stops only what it started: its own vite process group and its own Chrome (and the PC-side browser, closed cleanly). No `report.json` is written when a run is interrupted, so a missing report means the run did not finish.

## PC first, laptop as fallback

| Flag        | Browser                                                           |
| ----------- | ----------------------------------------------------------------- |
| none (auto) | The GPU PC when it is reachable, otherwise the laptop             |
| `--local`   | Laptop only. Use this by default when the PC is not needed        |
| `--remote`  | PC only, no fallback; a setup error (exit 2) if it cannot be used |

`--local` and `--remote` are exclusive. The runner prints a line naming the browser it got. If the PC drops mid-run the run falls back to the laptop, except with `--update`, which never reruns. The laptop browser uses a software renderer (SwiftShader), so fps numbers there mean nothing: judge frame rate on the PC or a real device. The PC config comes from the environment or a local, untracked file: see the header of `tools/gpu/config.ts`. Do not run PC QA between 23:00 and 07:00.

## Where output goes

Everything lands in `~/.scratch/qa/<suites>-<timestamp>/`, or in `--out <dir>`:

- `report.json`: the browser used, and per suite `ok` and its problems. When the run fails with exit 2 it is still written, with `ok: false`, the `stage` it stopped at, an `errorCode` and the suites finished so far (see `docs/TESTING.md`, Failure report).
- `smoke-title.png` and other screenshots.
- `dist/`: the build the run served.

The runner prints `report: <path>` on the last line.

## Refreshing visual baselines

Baselines are PNGs in `tests/qa/baselines/<platform>/`. Only `linux` baselines are committed, because fonts and rasterisation differ per OS. On other platforms the visual suite reports "skipped" for a screen with no local baseline.

1. Make the change that alters a screen on purpose.
2. Run `corepack pnpm qa visual --update` on Linux (the PC, `--remote`, if it is a Linux box).
3. Look at each updated PNG before accepting it.
4. Commit the changed `linux` PNGs with the change that caused them.

`--update` on a laptop writes a local platform folder. Do not commit it.

## QA module reference

One row per file under `tools/qa/`. Tests are in `tools/qa/*.test.ts` and `tools/qa/suites/*.test.ts`; `corepack pnpm test` runs them through `node --test`.

| Module                   | What it does                                                                                                                                                                                                                                                                                                                      | Test                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `run.ts`                 | The `qa` runner: parses flags, builds into `<out>/dist`, picks the browser, runs the suites, writes `report.json`                                                                                                                                                                                                                 | `run.test.ts`                                                                                      |
| `chrome.ts`              | Launches our own headless Chrome (`launchChrome`), resolves its path (`--chrome`, `CHROME_PATH`, then the platform default), kills only the PID it spawned                                                                                                                                                                        | `chrome.test.ts`                                                                                   |
| `chrome-flags.ts`        | Pure builder for the Chrome command line (`chromeArgs`) and the `GPU_ENV` launcher env for the GPU PC                                                                                                                                                                                                                             | `chrome-flags.test.ts`                                                                             |
| `cdp.ts`                 | Minimal DevTools Protocol client over Node's built-in WebSocket (`createCdp`): reads `DevToolsActivePort`, picks the page target, connects with a deadline, classifies probe failures and diagnoses an unresponsive page (`PageUnresponsiveError`, `diagnosePage`)                                                                | `cdp.test.ts`                                                                                      |
| `helpers.ts`             | Shared suite helpers: flags, a free port, the E2E build served by `vite preview`, page evaluation, polling, keyboard and pointer input, memory-leak checks; `installSignalCleanup` (closers, then exit 130 or 143), `groupStop` (idempotent SIGTERM to the vite process group) and `waitForVite` (waits until the server answers) | `helpers.test.ts`                                                                                  |
| `png.ts`                 | PNG decoder and encoder on `node:zlib` (8-bit, non-interlaced) plus a pixel diff (`diffImages`) used by the visual suite                                                                                                                                                                                                          | `png.test.ts`                                                                                      |
| `resolutions.ts`         | The 12-size matrix data (`SIZES`) and the pure layout checks the matrix suite calls (`checkMeasure`, `checkViewport`, `checkBuffer`)                                                                                                                                                                                              | `resolutions.test.ts`                                                                              |
| `remote.ts`              | Chooses the browser: the GPU PC when it can, else the laptop (`acquireBrowser`); `--local` and `--remote` parsing; drop fallback; report building                                                                                                                                                                                 | `remote.test.ts`                                                                                   |
| `remote-chrome.ts`       | Launches the QA browser inside WSL on the GPU PC and returns a handle shaped like `ChromeHandle`; all I/O is injectable                                                                                                                                                                                                           | `remote-chrome.test.ts`                                                                            |
| `probes/glCount.ts`      | Standalone probe, not a `qa` suite: counts live GL objects per WebGL context over title, story and Exit-to-title cycles (`node tools/qa/probes/glCount.ts`); needs a `VITE_E2E=1` build                                                                                                                                           | `glCount.test.ts` (the `HOOK` script only)                                                         |
| `suites/playthrough.ts`  | The `play` suite: Title cycles, the story flow, memory after each chapter                                                                                                                                                                                                                                                         | `suites/playthrough.test.ts`                                                                       |
| `suites/visual.ts`       | The `visual` suite: still screens against PNG baselines in `tests/qa/baselines/<platform>/`                                                                                                                                                                                                                                       | `visual.test.ts` (`SCREENS`, `seedExpression`)                                                     |
| `suites/context-loss.ts` | The `context-loss` suite: loses and restores the WebGL context, then checks the canvas draws and memory is back at baseline; exports only the browser-driving `contextLoss`                                                                                                                                                       | `suites/context-loss.test.ts` (fake-CDP tests; the memory rules it uses are in `helpers.test.ts`)  |
| `suites/matrix.ts`       | The `matrix` suite: canvas alignment, buffer size, overlays and 44 px buttons at every size; exports the browser-driving `matrix` plus the Title helpers `loadTitle`, `startFromTitle` and `CONFIRM_YES`, its pure checks live in `resolutions.ts`                                                                                | `suites/matrix.test.ts` (Title helpers); `resolutions.test.ts` covers the layout checks            |
| `suites/perf.ts`         | The `perf` suite: frame time p50/p95, draw calls and memory at Title and each set piece; record only, writes `perf.json`                                                                                                                                                                                                          | `perf.test.ts`                                                                                     |
| `suites/textmax.ts`      | The `textmax` suite: with Text size 200 %, each panel must fit the viewport or scroll to its buttons; reports overflow only                                                                                                                                                                                                       | `suites/textmax.test.ts` (`panelProblems`, `PANELS`)                                               |
| `suites/title.ts`        | The `title` suite: loads the Title with a finished save in several windows (some short, some narrow) and measures the heading and every button; at normal text the screen must not scroll; exports `titleProblems` (pure) and the browser-driving `title`; no `VITE_E2E` build | `suites/title.test.ts` |
| `suites/trailer.ts`      | The `trailer` suite: from the Title button, skips the trailer, plays it to the end (a screenshot about every 5 s) and skips it under reduced motion; each run must return to the Title with focus on the button; no `VITE_E2E` build | `suites/trailer.test.ts` (`waitProblem`, `focusProblem`, the copied button text and total length) |
| `suites/smoke.ts`        | The `smoke` suite: loads Title; no pageerror, console.error, off-origin request or HTTP 400+; under `--base` also fetches `privacy.html` with a 5 s timeout (a network error is a problem, not an abort); a request counts as on-origin only on an exact origin match                                                             | `suites/smoke.test.ts` (`requestProblem`, `responseProblem`, `consoleProblem`, `baseFetchProblem`) |

## Manual device pass

Automated suites cannot judge feel. Before a release (see [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)), do this on a real laptop or desktop. There is no phone pass: this is not a phone game (see [GAME-DESIGN.md](GAME-DESIGN.md)).

1. Load the game in Safari and in Firefox. Note the versions.
2. Title: loads in a few seconds, no error, no sound until the first click or key press.
3. Play chapter 1 to its mini-game. Watch for dropped frames during the Big Bang and the three.js background; note "smooth", "some stutter" or "unplayable".
4. Resize the window and zoom the browser mid-story and mid-mini-game: both canvases stay aligned and no state is lost.
5. Turn on Reduce Motion in the system settings and reload: the Big Bang must fade, not flash.
6. Switch tab and back, and sleep and wake the computer: the game must keep running or resume, not go blank.

Record the device, result and any bug in a ticket. Nobody can lose for good in the game, so also check that a failed mini-game still offers retry, hint or skip.

## Kid playtest script (for T-0045)

Audience: ages 9 to 13 (see [AUDIENCE.md](AUDIENCE.md)). The Pause menu has a Feedback button (`src/game/ui/FeedbackPanel.ts`) with a three-face rating, a "This was confusing" button and a short export code an adult can copy by hand; nothing is sent anywhere. Also take notes by hand.

Before: get a parent or carer's agreement. Collect no name, photo or recording. Notes carry only an age and a first-session or repeat tag.

1. Say: "We are testing the game, not you. Nothing you do is wrong. You can stop any time."
2. Hand over the device with the game on the Title. Say nothing about how to play.
3. Ask the child to think aloud. Stay quiet and keep your hands off the device.
4. Time and note: how long to find New game; where they stop or look puzzled; any text they skip; any tap that does nothing.
5. In the fusion mini-game, note whether they work out the goal without help, whether they ask for a hint, and what they do after a failed try.
6. After 10 to 15 minutes, ask: "What was the game about?", "What was the most confusing part?", "What would you change?", "Would you play it again?"
7. Check one science idea: ask them to say in their own words what happened just after the Big Bang. Wrong answers are a finding about the story, not the child.
8. Show the three faces and ask for one pick (Pause menu, Feedback).
9. Thank them. Write up the notes the same day as findings, each with an age tag, and file them as tickets; do not name the child.
