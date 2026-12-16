---
id: T-1402
title: Save warning text is set after a short delay, focus restore uses the previous focus
kind: fix
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts]
---
## Goal
Review of T-1397..1399: SaveWarning.ts:53 sets the live-region text in the same task as appendChild, so screen readers may still miss it. Set the text after about 100 ms (setTimeout, cleared in dispose); test it is empty straight after show and filled once fake timers run. Also record the element that had focus just before the Dismiss button got it (focusin relatedTarget), fall back to the earlier element, and use plain isConnected (give the test fake an isConnected getter). No warning text or position change.
