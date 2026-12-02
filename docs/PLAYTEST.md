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

`corepack pnpm qa <suite>... [--local | --remote] [--chrome <path>] [--out <dir>] [--update]`

Exit 0 means every suite is green, 1 means a suite failed, 2 means a usage or setup error. The runner builds into `<out>/dist` first, then runs the suites in order.

| Suite        | Command                                 | Checks                                                                                                                              |
| ------------ | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| smoke        | `corepack pnpm qa smoke --local`        | Title loads; no page error, `console.error`, off-origin request or HTTP error; saves `smoke-title.png`                              |
| visual       | `corepack pnpm qa visual --local`       | Still screens against PNG baselines, reduced motion emulated, back canvas masked                                                    |
| play         | `corepack pnpm qa play --local`         | Playthrough: 20 Title enter/exit cycles (one WebGL context, flat memory), then the story flow                                       |
| context-loss | `corepack pnpm qa context-loss --local` | WebGL context loss and restore; memory returns to baseline                                                                          |
| matrix       | `corepack pnpm qa matrix --local`       | Two-canvas alignment, buffer size, overlays and 44 px buttons at 12 sizes (layout only, see [qa/resolutions.md](qa/resolutions.md)) |

Several suites can run in one go: `corepack pnpm qa smoke visual --local`. The `play`, `context-loss` and `matrix` suites get a `VITE_E2E=1` build, which exposes the `window.__tjProbe` test hook.

### Play suite flags

| Flag                             | Meaning                                   |
| -------------------------------- | ----------------------------------------- |
| `--reduced`                      | Emulate `prefers-reduced-motion: reduce`  |
| `--seed-save <chapterId>:<step>` | Start from a seeded save                  |
| `--cycles <n>`                   | Title enter/exit cycles (default 20)      |
| `--max-ms <n>`                   | Time budget for the run (default 1200000) |

Example: `corepack pnpm qa play --reduced --local`.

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

## Manual device pass

Automated suites cannot judge feel, real touch or real rotation. Do this on a real phone before a release (see [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)), using the owner's own device and a build served from your machine on the local network. Do not paste addresses into the repo.

1. Load the game on an iPhone in Safari. Note the model and iOS version.
2. Title: loads in a few seconds, no error, no sound until the first tap.
3. Play chapter 1 to its mini-game. Watch for dropped frames during the Big Bang and the three.js background; note "smooth", "some stutter" or "unplayable". Use Safari's Web Inspector from a Mac if a fps number is needed (planned: an on-screen fps readout).
4. Rotate to portrait and back to landscape, mid-story and mid-mini-game. The rotate hint must show in portrait; the game must resume in landscape with both canvases aligned and no state lost.
5. Tap every button: each must be easy to hit with a thumb (44 px minimum).
6. Turn on Reduce Motion in iOS settings and reload: the Big Bang must fade, not flash.
7. Lock and unlock the phone, and switch app and back: the game must keep running or resume, not go blank.
8. Repeat steps 3 to 5 on one Android phone if there is one.

Record the device, result and any bug in a ticket. Nobody can lose for good in the game, so also check that a failed mini-game still offers retry, hint or skip.

## Kid playtest script (for T-0045)

Audience: ages 9 to 13 (see [AUDIENCE.md](AUDIENCE.md)). The Pause menu has a Feedback button (`src/game/ui/FeedbackPanel.ts`, T-0829) with a three-face rating, a "This was confusing" button and a short export code an adult can copy by hand; nothing is sent anywhere. The button shows only where the shell passes the `feedback` option to `mountPauseMenu` (wiring is a follow-up); until then, take notes by hand.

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
