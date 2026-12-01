# Testing

Covers how to run the tests, where they live and what the docs honesty test checks. Source of truth: `package.json`; status: current.

## Commands

| Command                                | Runs                                                                        |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `corepack pnpm test`                   | Vitest, then `node --test` on `tools/ci/*.test.ts` and `tools/qa/*.test.ts` |
| `corepack pnpm exec vitest run <file>` | One Vitest file                                                             |
| `corepack pnpm check:post-merge`       | typecheck, lint, test (after each local merge)                              |
| `corepack pnpm gate`                   | typecheck, lint, depcruise, test, build (before any push)                   |

## Layout

| Where                | Runner                        | Notes                                                  |
| -------------------- | ----------------------------- | ------------------------------------------------------ |
| `src/**/*.test.ts`   | Vitest, `environment: 'node'` | The only place Vitest collects from (`vite.config.ts`) |
| `tools/ci/*.test.ts` | `node --test`                 | Tests for the CI scripts and the docs honesty test     |
| `tools/qa/*.test.ts` | `node --test`                 | Tests for the QA tooling                               |

A test placed anywhere else is silently skipped. Scratch output goes in `~/.scratch/`.

## Docs honesty test

`tools/ci/docs-links.test.ts` reads every `docs/**/*.md` outside code fences and checks:

1. Every link in the index resolves, and every doc (except ADRs, which `adr/README.md` lists) is linked from the index.
2. Every relative link in every doc resolves.
3. A backticked path that starts with a top-level directory exists (a `.ts` or `/index.ts` suffix is allowed).
4. A `pnpm` script named in a doc exists in `package.json`.
5. No IPv4 address and no user-at-host string appears.
6. [REPO-MAP.md](REPO-MAP.md) names every top-level directory.

A line containing the word `planned` is exempt from checks 2 to 4. A short list of known broken paths in the test file is the only other exemption; it shrinks as the docs are fixed and never grows.

## QA key presses

`press()` and `keyEvent()` in `tools/qa/helpers.ts` dispatch DOM `KeyboardEvent`s through `Runtime.evaluate` (on the focused element, bubbling to `document` and `window`, with key, code and keyCode set). Phaser's keyboard plugin listens on `window` and reads `keyCode`, and the DOM panels listen on `document` or an element, so both receive them. `Input.dispatchKeyEvent` is only used with the explicit `{ trusted: true }` option, because a key the page does not `preventDefault` makes Chrome play the system alert beep (NSBeep) on macOS. `tools/qa/helpers.test.ts` checks the default with a fake CDP.

## QA context loss

`node tools/qa/run.ts context-loss` (with a `VITE_E2E=1` build, which the runner makes in its out dir) loses and restores the WebGL context in a real headless Chrome through `WEBGL_lose_context`. The Node tests count `renderer.info.memory` with a fake renderer; only a real browser shows that three's own restore listener runs before ours. The suite reads memory at Title, calls `loseContext()` (the back canvas must hide), `restoreContext()` (it must show again and issue draw calls, with one WebGL context), then enters a chapter, exits to Title and checks memory is back at the first reading. Keys are DOM `KeyboardEvent`s, as above. Suite: `tools/qa/suites/context-loss.ts`.
