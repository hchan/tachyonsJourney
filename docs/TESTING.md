# Testing

Covers how to run the tests, where they live and what the docs honesty test checks. Source of truth: `package.json`; status: current.

## Commands

| Command                                | Runs                                                                                                     |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `corepack pnpm test`                   | Vitest, then `node --test` on `tools/ci/*.test.ts`, `tools/qa/*.test.ts` and `tools/qa/suites/*.test.ts` |
| `corepack pnpm exec vitest run <file>` | One Vitest file                                                                                          |
| `corepack pnpm check:post-merge`       | typecheck, lint, test (after each local merge)                                                           |
| `corepack pnpm gate`                   | typecheck, lint, depcruise, test, build (before any push)                                                |

## Layout

| Where                       | Runner                        | Notes                                                  |
| --------------------------- | ----------------------------- | ------------------------------------------------------ |
| `src/**/*.test.ts`          | Vitest, `environment: 'node'` | The only place Vitest collects from (`vite.config.ts`) |
| `tools/ci/*.test.ts`        | `node --test`                 | Tests for the CI scripts and the docs honesty test     |
| `tools/qa/*.test.ts`        | `node --test`                 | Tests for the QA tooling                               |
| `tools/qa/suites/*.test.ts` | `node --test`                 | Tests for the QA suites (`playthrough.test.ts`)        |

A test placed anywhere else is silently skipped. Scratch output goes in `~/.scratch/`.

## Mini-game contract test

`src/game/minigames/allGames.contract.test.ts` runs every mapped mini-game through the same
lifecycle: start, two misses, Skip, shutdown, start again, shutdown, then `init` twice with no
shutdown, and a final shutdown. After that it asserts no key, pointer, window, scene-event or DOM
leftovers. `reinit()` on the scene harness (`testing/sceneHarness.ts`) runs `init` again without
shutdown or `create`. Two deliberately leaky stub scenes prove the check fails. Known gap:
`init` after `create` with no shutdown leaks DOM nodes and a window listener in `MiniGameScene`
(an `it.todo`, followed up in a ticket).

## Docs honesty test

`tools/ci/docs-links.test.ts` reads every `docs/**/*.md` outside code fences and checks:

1. Every link in the index resolves, and every doc (except ADRs, which `adr/README.md` lists) is linked from the index.
2. Every relative link in every doc resolves.
3. A backticked path that starts with a top-level directory exists (a `.ts` or `/index.ts` suffix is allowed).
4. A `pnpm` script named in a doc exists in `package.json`.
5. No IPv4 address and no user-at-host string appears.
6. [REPO-MAP.md](REPO-MAP.md) names every top-level directory.

`corepack pnpm docs:planned` (`tools/ci/docs-planned.ts`, part of `gate`) fails if a doc line says `(planned)` next to a ticket id whose ticket is done. It only warns (`docs-planned: warn: ... dropped`, exit code unchanged) when the ticket is dropped.

`tools/ci/size-check.ts` (the `size` script in `gate`) holds provisional gzip budgets per chunk kind: entry, `story` (`src/story/**`, split out in `vite.config.ts` so story data does not inflate the entry, T-0552), phaser, three, three-extras and lazy.

A line containing the word `planned` is exempt from checks 2 to 4. A short list of known broken paths in the test file is the only other exemption; it shrinks as the docs are fixed and never grows.

## QA key presses

`press()` and `keyEvent()` in `tools/qa/helpers.ts` dispatch DOM `KeyboardEvent`s through `Runtime.evaluate` (on the focused element, bubbling to `document` and `window`, with key, code and keyCode set). Phaser's keyboard plugin listens on `window` and reads `keyCode`, and the DOM panels listen on `document` or an element, so both receive them. `Input.dispatchKeyEvent` is only used with the explicit `{ trusted: true }` option, because a key the page does not `preventDefault` makes Chrome play the system alert beep (NSBeep) on macOS. `tools/qa/helpers.test.ts` checks the default with a fake CDP.

## QA context loss

`node tools/qa/run.ts context-loss` (with a `VITE_E2E=1` build, which the runner makes in its out dir) loses and restores the WebGL context in a real headless Chrome through `WEBGL_lose_context`. The Node tests count `renderer.info.memory` with a fake renderer; only a real browser shows that three's own restore listener runs before ours. The suite reads memory at Title, calls `loseContext()` (the back canvas must hide), `restoreContext()` (it must show again and issue draw calls, with one WebGL context), then enters a chapter, exits to Title and checks memory is back at the first reading. Keys are DOM `KeyboardEvent`s, as above. Suite: `tools/qa/suites/context-loss.ts`.

## QA play suite

`node tools/qa/run.ts play` (`tools/qa/suites/playthrough.ts`) plays the whole game through the DOM and CDP. It reads the screen with `__qa.screen()` in `tools/qa/helpers.ts`, which returns one `kind`: `ending`, `title`, `choice`, `dialog`, `bigbang`, `facts`, `story`, `unknown`, and the mini-game kinds `mg-placeholder`, `mg-dodge`, `mg-fusion`, `mg-colourpick`, `mg-timing`, `mg-platformer`, `mg-string`, `mg-spin`, `mg-barcode`, `mg-fossil`, `mg-kitchen`, `mg-redshift`, `mg-ratio`, `mg-zone-hold` and `mg-zone-push`. The five newest (spin, barcode, fossil, kitchen, redshift) are found by the presence of their `data-*-ui` root, not by visibility, because the stage frame can measure 0x0 at first (T-0760, T-0809).

Each mini-game is failed on purpose until Skip shows, then the bot takes Skip, so nobody has to win. The games with a bot (placeholder, colour pick, ratio, fusion, timing, both zone games, platformer, string) play a deliberately losing move, press Try again when it is offered, and click Skip (`Skip`, `Skip this game` or `Skip for now`) the moment it appears. The spin, barcode, fossil, kitchen and redshift games have no bot: the suite clicks Try again if shown (looked up unscoped, because the attempt panel sits beside the game root), otherwise the first enabled button in the game root, until Skip appears. If Skip is pressed and the game has not finished 5 s later, that is reported as a bug.

A screen is stuck when its kind, line, chapter and step have not changed for 120 s (`stuckMs`); the suite takes a `stuck-<chapter>-<kind>` screenshot and reports a bug. `tools/qa/suites/playthrough.test.ts` and `tools/qa/helpers.test.ts` cover the fallback click and the classifier. The ch01 "stuck" in the spin game on an earlier remote run was the play bot's, not the probe's, and T-0760 and T-0809 fixed it. A remote re-run of `qa play --remote` after those fixes has not been confirmed.

## QA browser: the GPU PC or the laptop

`node tools/qa/run.ts <suite>... [--local | --remote]` (`tools/qa/run.ts`, `tools/qa/remote.ts`) picks where the browser runs. The suites are the same either way. `--local` and `--remote` together are a usage error (exit 2).

| Mode           | Browser                           | When it applies                                                                                                                                             |
| -------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| auto (no flag) | The GPU PC, else the laptop       | The default. The PC is tried first; any failure, including an unresponsive page, falls back to the laptop (reasons below).                                  |
| `--local`      | Laptop Chrome with `vite preview` | No PC use at all. Use it when the PC is not set up or you want the software renderer.                                                                       |
| `--remote`     | The GPU PC only                   | Never falls back: a PC failure, an unresponsive page, a dropped connection, a missing config, a software renderer or a non-NVIDIA GPU is an error (exit 2). |

The build always goes to `<out>/dist` (`--out`, default under `~/.scratch/qa/`), because the PC serves a production build. The `play` and `context-loss` suites get a `VITE_E2E=1` build. On the laptop, `vite preview` serves the same folder. The PC path is set up through the gitignored `local.json` in `tools/gpu`; see [art/GPU-TRANSPORT.md](art/GPU-TRANSPORT.md) section 9. With no config at all, auto mode runs on the laptop and prints no reason.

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

Fallback reasons (a short code, never a host): `PC_BUSY` (the GPU-lane lock, the GPU guard (utilisation at most 30 %, free VRAM at least 2048 MiB; CPU load only as a fallback when the PC has no `nvidia-smi`; browser QA also refuses a 1-minute load above 0.75 of the PC's cores, reported as `cpu load N of M cores`, and art jobs do not) or the memory guard timed out), `QUIET_HOURS` (the PC is reserved overnight: browser QA refuses to start from 22:30, art jobs from 23:00, both until 07:00), `UNREACHABLE`, `TIMEOUT`, `CHROME_FAILED` (Chrome or the upload did not start, or the page did not answer a `Runtime.evaluate` probe before the deadline: 60 s on the PC, 10 s on the laptop, tried every 5 s with a new connection each time), `SOFTWARE_RENDERER` (the PC browser reports SwiftShader, llvmpipe, Basic Render or WARP), `wrong GPU: <renderer>` (the PC browser's WebGL renderer does not name NVIDIA, for example the integrated AMD GPU; the launcher sets `MESA_D3D12_DEFAULT_ADAPTER_NAME=NVIDIA` so the RTX card is chosen), a config error code such as `BAD_CONFIG`, and `DROPPED`. `DROPPED` means the PC connection died during the suites: in auto mode `qa` closes the PC browser, prints a second `browser:` line and reruns the whole suite list once on the laptop. `PAGE_UNRESPONSIVE` (an auto-mode fallback, shown as `browser: local (fallback)` in the report) is the same rerun after the page never answered. With `--remote` neither happens: the run fails with exit 2.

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
