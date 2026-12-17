---
id: T-1470
title: Save and settings tests reject built-in property names as textSize
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/save.test.ts, src/core/settings.test.ts]
---
## Goal
Tests only (source read-only). save.ts:58 guards with Object.hasOwn(TEXT_SCALE, size); settings.ts:21 keeps the previous value when the cleaned size differs. No test uses names like 'toString', 'constructor' or '__proto__'. Assert sanitiseSettings({ textSize: 'toString' }) gives the default and updateSettings(save, { textSize: 'constructor' }) keeps the previous size.
Fails first: change Object.hasOwn(TEXT_SCALE, size) to size in TEXT_SCALE.
