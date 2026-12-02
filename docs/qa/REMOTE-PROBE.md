# Remote QA: "The browser page did not answer a probe."

Status: fixed on 2026-12-01 (T-0734): the GPU lane uses `--use-angle=gl-egl --ozone-platform=headless`; one remote smoke then gave `browserHost: pc`.

## Symptom

`corepack pnpm qa smoke --remote` builds, the PC Chrome starts and the tunnel opens, then the run
ends with `The browser page did not answer a probe.` (exit 2) after the 60 s deadline.
`--local` passes. Auto mode falls back to the laptop.

## Evidence (three `--remote --debug` runs, 2026-12-01 19:00-19:15)

- `targets.json`: exactly one target, `page` at `about:blank`. Target choice is not the problem.
- `probe.json`: the WebSocket to the page opens on every try, then `Runtime.evaluate("1")` gets no
  answer for 5 s, on every one of 8-11 tries (`errors`: all `probe: no answer`).
- `probe.json` `diag` (a one-off sweep on a connected page, 3 s per call):
  - answered at once: `Browser.getVersion`, `Target.getTargets`, `Page.navigate`.
  - never answered: `Page.getFrameTree`, `Runtime.enable`, `Runtime.evaluate`, `Page.enable`, and
    `Runtime.evaluate` again after the navigate.
  - So the browser process and the tunnel are fine; the page's renderer never answers.
- `session.log` (PC Chrome log, redacted): the GPU process starts about 30 s after Chrome and dies
  at once: `ANGLE Display::initialize error 12289: Could not open the default X display`,
  `eglInitialize OpenGL failed with error EGL_NOT_INITIALIZED`,
  `Exiting GPU process due to errors during initialization`.

## Cause

Most likely cause (strong evidence, fix not yet confirmed): the GPU-lane Chrome uses
`--use-gl=angle --use-angle=gl`, and ANGLE's GL backend opens an X display. The PC session that runs
the command has no usable X display, so the GPU process cannot initialise and the page's renderer
never becomes usable. This is not a probe or target bug. Smoke passed on 2026-12-01 at 13:01 and
13:20 with the same flags, so something in the PC's session environment changed since (for example
the X display or its socket was not available to the non-interactive shell); the probe added in
T-0420 only made the hang visible, it did not cause it.

## Fix

T-0652 spent its remote runs on diagnosis. T-0734 tried the candidates in order; the first one
(1) passed in one remote run, so 2 was not needed. 3 shipped as an early check.

1. `--use-angle=gl-egl` (EGL on Mesa d3d12, no X display needed), possibly with `--ozone-platform=headless`.
2. Point the PC Chrome at the session's X display in the inner script (`DISPLAY`).
3. Fail early: the inner script checks the Chrome log (filled under `--debug`) for `Exiting GPU process`
   and exits with `GPU process failed` before TJ_READY, instead of a 60 s probe timeout.

## What T-0652 changed in the tooling

- `qa --debug` now also covers the renderer check at the start of a run (before, it recorded nothing
  for the step that failed).
- `probe.json` records the reason for every failed try (`errors`) and, once, the `diag` sweep above.
- A connect that finishes after its try budget is closed instead of left open.

## Using `--debug`

`corepack pnpm qa smoke --remote --debug --out ~/.scratch/qa-runs/<name>` writes
`<out>/debug/`:

| File           | What it holds                                                        |
| -------------- | -------------------------------------------------------------------- |
| `targets.json` | type and URL of every browser target the last try saw                |
| `probe.json`   | a timestamp and a reason per try, the `diag` sweep, `ok`, ready time |
| `session.log`  | the last 200 lines of the PC Chrome log, redacted                    |

Read `diag` first: calls that answer say the browser and tunnel are alive; calls that hang say the
renderer is not. Then read `session.log` for GPU or renderer errors. Never put the host, address or
user in notes; use `<gpu-host-alias>`.

## A second remote start right after a passing smoke (T-0748, 2026-12-01)

Symptom: `qa smoke --remote` passed, and a `play --remote` started about 20 s later failed at stage
`renderer` with the same `did not answer a probe` (8 tries, all `probe: no answer`).

Evidence (`--debug`, reports `~/.scratch/qa-runs/t0748-1-smoke` and `t0748-1-play`):

- `targets.json` and `probe.json` look like the T-0734 case: one `about:blank` page, `Browser.getVersion`
  and `Target.getTargets` answer, every page-level call hangs.
- `session.log` differs: the passing smoke logs the GPU process starting (`InitializeSandbox() ...
gpu-process`); the failing play never logs it in the 100 s it ran. The renderer waits on a GPU
  process that does not come up.
- A read-only look at the PC after the failure found no leftover `google-chrome` or `http.server`,
  an empty `$HOME/tj-qa/`, GPU 0 %, and plenty of memory. So no profile, port or process was left
  behind by the first run (each run already has its own profile folder and the PC's http port is free).
- The same `play --remote` run alone, a minute later (`t0748-2-play`), connected on the first try. So
  the failure needs the previous session to have just ended; it is not the build or the flags.

Cause (not fully proven): the GPU process of the next Chrome is started while the previous run's
GPU/D3D12 teardown is still settling. The old teardown signalled only Chrome's process group and
released the lane lock at once, so a helper outside that group, or the GPU itself, could still be
mid-exit when the next run took the lock.

Change: the inner script's trap now also runs `tj_reap`: it waits up to 5 s for every process
whose command line holds this run's folder to exit, sends KILL to those PIDs (matched on the unique run folder,
so only our own Chrome), and idles `GPU_SETTLE_S` (5 s) before the lane lock is released.
Tests: a fake helper in its own session must be gone before `TJ_EXIT`.

Not confirmed on the real GPU: the three remote runs allowed for T-0748 were used up reproducing the
failure, so the smoke-then-play pair has not been re-run with the change. Re-run it
(`qa smoke --remote`, then `qa play --remote` at once) and, if it still fails, read `session.log`
for the GPU process line first. (The second play run also ended `FAIL` in chapter 1 ("stuck" in the
spin mission); that was the play bot not recognising the newer mini-games, not the probe, and T-0760 and T-0809 fixed it. See
[TESTING.md](../TESTING.md) "QA play suite". A remote re-run after those fixes is unconfirmed.)

## One retry when the GPU process never starts (T-0770)

T-0748's reap and 5 s settle did not fix the back-to-back case: a `play --remote` started right after a
passing `smoke --remote` (proof3, 2026-12-01 19:58-20:00) again failed at stage `renderer` with every
probe `no answer`, and its `session.log` had no `InitializeSandbox() ... gpu-process` line, while the
passing smoke's log did. A lone run a minute later works.

Change (`tools/qa/remote-chrome.ts`, inside the same lane-lock hold, on the PC): after Chrome's
`DevToolsActivePort` appears, the script waits up to `GPU_START_S` (45 s) for the GPU-process line
(`InitializeSandbox() ... in process gpu-process`) in `chrome.log`; Chrome now always logs to stderr,
which goes to that file (`--debug` still only decides whether the tail is echoed). A first live try that
looked for a `type=gpu-process` process instead reached TJ_READY on a run whose log never showed the
line, so the log is the signal. If none appears it prints `chrome: retry after GPU start failure`, stops Chrome (own PIDs
only, then `tj_reap`), idles `GPU_RETRY_WAIT_S` (60 s), and starts Chrome once more with a fresh profile
folder and a fresh DevTools port. A second miss exits `GPU process did not start` before TJ_READY, which
the laptop reports as `CHROME_FAILED` (the normal laptop fallback applies unless `--remote`). At most one
retry. A failure of another kind (Chrome never writes its port, the http probe fails) does not retry.
`defaultTimeoutMs` includes the retry time. The check runs on the PC, before TJ_READY, rather than after
the laptop's renderer probe, so the wait stays inside one lock hold without changing `remote.ts`.

Live result (2026-12-01, three remote runs): run 1 (`smoke`, with a `type=gpu-process` process check)
failed like proof3 (no GPU-process line in `session.log`) and no retry fired, which is why the log is the
signal. Runs 2 and 3 (`smoke`, then `play` right after) both reached a working page with the log check, on the
first attempt each, so the retry path itself has only been exercised by the local-bash tests, not on the PC.
(The `play` run then ended `FAIL` in chapter 1: a play-bot matter.)
