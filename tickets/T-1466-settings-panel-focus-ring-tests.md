---
id: T-1466
title: SettingsPanel tests cover the focus ring skipping disabled controls, ArrowDown and the volume floor
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/SettingsPanel.test.ts]
---
## Goal
Tests only (source is read only). SettingsPanel.ts:270 drops disabled controls from the focus ring; no test opens the panel with os: true (initial focus should land on the checked text-size radio, not the disabled Less motion box) or presses Tab while Sound is off. ArrowDown (:199) is never pressed, and the Math.max(0, ...) floor (:203) is never reached by stepping down from 0. Keep the fake DOM's disabled flag up to date after update().
Fails first: delete the .filter((e) => !e.disabled) at :270; delete the ArrowDown clause at :199; remove the Math.max(0, clamp at :203.
