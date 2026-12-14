---
id: T-0337
title: QA key presses must not make Chrome beep on macOS
kind: bug
status: done
chapter: none
parent: T-0223
size: S
model: sonnet
depends: []
files: [tools/qa/helpers.ts, tools/qa/helpers.test.ts, docs/TESTING.md, tickets/done/T-0337-qa-keys-no-beep.md]
---
## Goal
The headless QA playthrough makes the owner's Mac play the system alert beep. `log show` on the `com.apple.coreaudio` subsystem shows `systemsoundserverd` getting actionID 4096 (the user's alert sound, NSBeep) from the QA Chrome processes (`--headless=new`, profile under `~/.scratch/qa/play-*`), in bursts that match each playthrough run. `--mute-audio` does not mute it, because it is a macOS system sound, not page audio. Cause: `keyEvent` in `tools/qa/helpers.ts:116` sends real key input through `Input.dispatchKeyEvent`. A key the page does not `preventDefault` travels up the Cocoa responder chain, and Chrome calls NSBeep.

Fix it in the QA helpers so no run can beep. Preferred: deliver key presses as DOM `KeyboardEvent`s dispatched in the page (`Runtime.evaluate` on `window`/`document.activeElement`, with key, code and keyCode set so Phaser's keyboard plugin and the DOM UI both receive them). Keep `Input.dispatchKeyEvent` only behind an explicit option, if a test really needs trusted input, and document that it beeps on macOS. Note it in docs/TESTING.md.

## Acceptance
- [ ] A unit test with a fake CDP checks that `press()` and `keyEvent()` use `Runtime.evaluate`, not `Input.dispatchKeyEvent`, by default.
- [ ] `corepack pnpm gate` passes.
- [ ] Main session check: one real playthrough run (`node tools/qa/suites/playthrough.ts --reduced`) still reaches the ending, and `log show --last 5m --predicate 'subsystem == "com.apple.coreaudio"'` shows no actionID 4096 request from that Chrome.
