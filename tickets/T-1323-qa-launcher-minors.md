---
id: T-1323
title: Chrome launcher and run.ts readiness minors from the T-1316 review
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1318, T-1322]
files: [tools/qa/chrome.ts, tools/qa/chrome.test.ts, tools/qa/run.ts]
---
## Goal
Code-reviewer on T-1316/T-1317. (1) run.ts ~280: the readiness loop does not sleep after a non-ok response and does not notice vite exiting early; reuse waitUntilReady from helpers.ts with a viteError or early-exit check. (2) run.ts ~208 stopVite: add the same stopped flag and signalCode check as T-1322. (3) chrome.ts ~58: resolve exited on error only when child.pid is undefined, so a failed kill() does not cancel the SIGKILL fallback; chrome.ts ~72 cleanup() uses exitCode === null and !signalCode like close(). (4) chrome.test.ts setup() writes under os.tmpdir(); use ~/.scratch instead. (5) Replace the (x as Error) casts with let e = null as Error | null. Tests for (3). Kill only our own PIDs. Run code-reviewer.
