---
id: T-1365
title: updateSettings: bad patch values keep a non-default previous value
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/settings.test.ts]
---
## Goal
Start from non-default settings. For each of the 6 boolean or number fields, a bad value (NaN, -0.1, string true, 1) keeps the previous non-default value; an unknown key never appears in settings; the input save is not mutated. Test only; report any production bug as T-new-*.
