---
id: T-1251
title: Core and story purity guard
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/purity.test.ts]
---
## Goal
New test: scan non-test .ts sources in src/core and src/story as text and fail on Math.random, Date.now, performance.now, window., document., localStorage, with a small reasoned allow-list (safeStorage.ts, rng.ts). Unit-test the scanner on a planted fixture string.
Tests only; no wording or data changes. If a test goes red because of a real bug, stop and report, file no fix. Never push.
