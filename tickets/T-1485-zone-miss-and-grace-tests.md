---
id: T-1485
title: zone: test a miss with shots left and the grace-timer reset
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/zone.test.ts]
---
## Goal
Cover src/core/zone.ts. (1) Line 186-187: fire one weak shot (-0.01), let it settle; status stays 'playing' and shotsLeft === cfg.shots - 1 (the existing all-miss test cannot catch an early fail). (2) Line 136: in hold mode stay out of the band for graceMs - 100, go back in for one step, go out for another graceMs - 100; status stays 'playing'. Work out step sizes and steer values for the current zoneConfig('hold') first.
Test-only: do not edit the source. Show each new test fails when the behaviour is broken (mutate, run, restore). Run the file with vitest, then the gate.
