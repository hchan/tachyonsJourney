---
id: T-0221
title: QA runner core (CDP, own headless Chrome)
kind: ci
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: []
files: [tools/qa/cdp.ts, tools/qa/chrome.ts, tools/qa/run.ts, tools/qa/cdp.test.ts, package.json, .gitignore]
---
## Goal
QA plan: Opus, 2026-11-30. Raw CDP over Node 22's built-in WebSocket: no new dependency. Browser rules: the runner launches its OWN headless Chrome (--remote-debugging-port=0 + DevToolsActivePort, own throwaway profile, --mute-audio, --autoplay-policy=user-gesture-required); never attaches to an existing browser; kills only the PID it started; ignore ports 9222/9333. Never /tmp.
Port launch and CDP plumbing from ~/.scratch/qa/pt.mjs. Chrome: --headless=new, SwiftShader, profile under the output folder deleted on exit and SIGINT. Chrome path from --chrome, then CHROME_PATH, then the OS default. Output --out, default ~/.scratch/qa/<suite>-<timestamp> (CI passes qa-artifacts/). Starts and stops `vite preview` itself. package.json: add only the script `"qa": "node tools/qa/run.ts"` (suites as args); .gitignore: `qa-artifacts/`. Only this ticket edits those two files. Replaces T-0093.

## Acceptance
- [ ] `corepack pnpm qa smoke` loads Title with no pageerror/console.error, no off-origin request, no 404; writes report.json.
- [ ] node test for the DevToolsActivePort parser and that cleanup kills only the spawned PID; no profile-* folder left.
- [ ] `corepack pnpm gate` green.
