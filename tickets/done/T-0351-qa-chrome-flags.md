---
id: T-0351
title: "QA: one Chrome flag builder with a swiftshader and a gpu profile"
kind: code
status: done
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/qa/chrome-flags.ts, tools/qa/chrome.ts, tools/qa/chrome-flags.test.ts, tickets/done/T-0351-qa-chrome-flags.md]
---
## Goal
Context: `qa <suite> --remote` will run the QA browser inside WSL on the owner's RTX 4060 PC (see T-0355). Probed 2026-12-01: WSL distro Ubuntu has /usr/bin/google-chrome, /dev/dxg, libd3d12.so and Mesa 25.2 (d3d12 gallium driver), python 3.12. The PC's sshd sometimes resets new connections during kex ("kex_exchange_identification: read: Connection reset by peer", ssh exit 255). Never put a host, IP, user, key or token in the repo; use `<gpu-host-alias>`. Everything is tested on the Mac with fakes or MockTransport; nothing in a test connects anywhere. Tool tests must live directly in tools/ci/ or tools/qa/ (the only node --test globs).

Move the flag list out of `tools/qa/chrome.ts` (about lines 41-59) into a pure `chromeArgs({ profile, gl: 'swiftshader' | 'gpu', extra?: string[] })` in `tools/qa/chrome-flags.ts`.
- Both profiles always include `--headless=new`, `--remote-debugging-port=0`, `--user-data-dir=<profile>`, `--mute-audio`, `--autoplay-policy=user-gesture-required` and any other flag the list has today.
- `swiftshader` is exactly today's list. `gpu` drops the swiftshader flags and uses `--use-gl=angle`, `--use-angle=gl`, `--ignore-gpu-blocklist`, `--enable-gpu-rasterization` (Linux Chrome on Mesa d3d12 in WSL). Also export `GPU_ENV = { GALLIUM_DRIVER: 'd3d12' }` for the launcher to set.
- `launchChrome` calls `chromeArgs({ gl: 'swiftshader' })`; local behaviour does not change.

## Acceptance
- [ ] Tests (fail first): swiftshader args deep-equal today's list; gpu has no "swiftshader" and keeps mute, autoplay and port 0; `extra` is appended; profile path is passed through.
- [ ] `corepack pnpm gate` passes.
