---
id: T-1482
title: ticketfiles.ts: test setStatus keeps CRLF line endings
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/ticketfiles.test.ts]
---
## Goal
Cover tools/ci/ticketfiles.ts:63 (setField puts the \r back on the rewritten line). Test: take the existing sample ticket text, convert to CRLF, then assert setStatus(c,'done') equals c.replace('status: ready','status: done'). Also renameNew if it goes through setField.
Test-only: do not edit the tool itself. Use temp dirs under ~/.scratch (the existing fixtures do) and clean up. Show each new test fails when the behaviour is broken (mutate, run, restore). Run `node --test` on the file, then the gate.
