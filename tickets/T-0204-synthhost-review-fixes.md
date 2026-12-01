---
id: T-0204
title: SynthHost review fixes (stale pad, close rejection, throwing listener)
kind: code
status: ready
chapter: none
parent: T-0151
size: S
model: sonnet
depends: [T-0151]
files: [src/game/audio/SynthHost.ts, src/game/audio/SynthHost.test.ts]
---
## Goal
Fix the findings from the disposal review of SynthHost.
1. `setPad` must call `fadeOutPad()` before the running-state check, so `setPad(null)` or a new pad never leaves the old pad playing while the context is suspended. Start the new pad only when running; `unlock()` must then start the wanted pad.
2. `ctx.close()` in `destroy()`: swallow a rejection (`.catch(() => {})`).
3. Wrap each `onCue` listener call in try/catch so one throwing listener cannot stop a cue.
4. Cap live voices (drop the oldest or ignore new cues past a small cap, e.g. 32).

## Acceptance
- [ ] A test for each of 1-4 using the fake context; `corepack pnpm gate` green.
