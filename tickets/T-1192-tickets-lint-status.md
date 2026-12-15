---
id: T-1192
title: tickets lint: flag an unknown status
kind: ci
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---
## Goal
A typo such as status: redy quietly keeps a ticket out of tickets:ready. Lint status on every ticket. Do not check kind, size or model (finished tickets use values outside the README schema); do not touch tickets/README.md. Also fix 'unknown priority: medium' on T-1174 and T-1175 only if they are still in tickets/. Run tickets:lint first. Test first with a redy fixture.
