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
