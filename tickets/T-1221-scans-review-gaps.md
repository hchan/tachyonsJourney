---
id: T-1221
title: Photosensitivity and canvas-text scans: close review gaps
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/photosensitivity.test.ts, src/game/noCanvasText.test.ts]
---
## Goal
From the review of T-1216 and T-1217. (1) Assert every allowlist key names an existing file, and use one key base (relative to src/) in both tests. (2) noCanvasText: scan across line breaks (this.add newline .text() and include src/main.ts. (3) photosensitivity: stop flagging red-shift, red giant and comments (redshift is ch10 topic); also catch #f00, 8-digit hex, setRGB(1,0,0) and hsl red; also scan time.addEvent with loop or repeat that toggles visibility or alpha at over 3 per second. Red first with a sample per case. Do not change colours or copy; allowlist with a reason and report.
