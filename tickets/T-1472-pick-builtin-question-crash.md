---
id: T-1472
title: pick() must not throw for a built-in property name as the question id
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/endingPath.ts, src/core/endingPath.test.ts]
---
## Goal
endingPath.ts:11-14 looks up FATE_QUESTIONS[question]; for 'toString' that is a function, so q?.options.find throws a TypeError, although the file header promises unknown input carries on with the canonical story. Guard with Object.hasOwn(FATE_QUESTIONS, question) and return { kind: 'continue' }. Add a test (existing one only tries 'zz', endingPath.test.ts:18) for 'toString', 'constructor' and '__proto__'.
Fails first: the new test throws on today's code.
