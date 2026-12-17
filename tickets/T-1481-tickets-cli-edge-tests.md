---
id: T-1481
title: tickets.ts: test no-front-matter tickets and bad --max
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.test.ts]
---
## Goal
Cover tools/ci/tickets.ts: (1) lines 87-96: loadEntry('T-0001-x.md','no fm') gives id 'T-0001-x', lintEntries reports /unreadable front matter: ticket has no front matter/, readyPack returns []. (2) lines 288-292 and 307: main(['ready','--max','0']), main(['ready','--max']) and main([]) each return 2 (the existing test only tries 'x').
Test-only: do not edit the tool itself. Use temp dirs under ~/.scratch (the existing fixtures do) and clean up. Show each new test fails when the behaviour is broken (mutate, run, restore). Run `node --test` on the file, then the gate.
