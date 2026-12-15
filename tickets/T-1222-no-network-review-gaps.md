---
id: T-1222
title: no-network: skip comments, add wss and protocol-relative URLs
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/no-network.ts, tools/ci/no-network.test.ts]
---
## Goal
From the review of T-1219. Comments such as // never call sendBeacon currently fail CI: ignore comment text (and decide for test files, document it). Also catch wss:// and protocol-relative //host URLs, bare open( on window, and scan dist .mjs files. One failing test per case first; the real tree must still pass; report any real hit rather than allowlisting silently.
