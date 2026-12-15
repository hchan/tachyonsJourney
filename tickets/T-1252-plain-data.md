---
id: T-1252
title: Story data is plain and serialisable
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/plainData.test.ts]
---
## Goal
New test: a generic isPlain walker (no functions, undefined, class instances or cycles) unit-tested on fixtures, then run on every chapter, DISCOVERIES and ending data; JSON round-trip deep-equals.
Tests only; no wording or data changes. If a test goes red because of a real bug, stop and report, file no fix. Never push.
