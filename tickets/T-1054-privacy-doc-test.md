---
id: T-1054
title: Test docs/PRIVACY.md against code and index.html
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/privacyDoc.test.ts]
---
## Goal
New test: the doc's save key equals SAVE_KEY; public/privacy.html exists and index.html links to it with a relative href; run the doc's own storage/network grep (localStorage, sessionStorage, indexedDB, fetch(, XMLHttpRequest, sendBeacon, WebSocket) over non-test files in src/ and allow only the save module. If it finds a real second use, do NOT add it to an allow-list: report it as a follow-up. Do not edit public/privacy.html or PRIVACY.md (T-1040 owns that).

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
