---
id: T-1219
title: no-network: add more API names
kind: ci
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/no-network.ts, tools/ci/no-network.test.ts]
---
## Goal
Add RTCPeerConnection, WebTransport, serviceWorker.register, importScripts and window.open( to the banned list. One failing test case per name first, then the real tree must still pass; allowlist with a reason if a real hit exists and report it.
