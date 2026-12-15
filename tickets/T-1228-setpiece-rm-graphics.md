---
id: T-1228
title: Setpiece reduced-motion test: record Graphics draws so WormholeScene is covered
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1220]
files: [src/game/scenes/setpieces/reducedMotion.contract.test.ts]
---
## Goal
From T-1220: WormholeScene is allowlisted in NOTHING_TRACKED_WHEN_ON because its motion-on run only redraws one Graphics (moveTo, lineTo) from update(), which the fakes do not record. Record Graphics draw calls (clear, moveTo, lineTo, lineStyle, arc and similar) in the fakes, so the started > 0 assertion can hold for it, then drop the allowlist entry. Red first: a stub that only redraws a Graphics each update must be counted as motion when reduced motion is off and flagged when on. Do not edit scene code.
