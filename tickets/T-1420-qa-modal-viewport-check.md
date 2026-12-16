---
id: T-1420
title: QA matrix compares modal dialogs with the viewport, not the canvas box
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/resolutions.ts, tools/qa/suites/matrix.ts, tools/qa/resolutions.test.ts, docs/qa/resolutions.md]
---
## Goal
At 390x844@3 the Pause panel is reported "outside the canvas box". That is by design: `[role="dialog"]` panels are position: fixed, centred on the viewport, max-height calc(100dvh - 2rem), scrollable (index.html ~line 115); the 16:9 canvas is only about 390x219 there. `checkViewport` (T-0247) already covers what matters for a modal.
1. `tools/qa/resolutions.ts`: add optional `modal?: boolean` to the `Measure.overlays` items; `checkOverlays` skips the canvas-box test for modal overlays; `checkViewport` still applies to them.
2. `tools/qa/suites/matrix.ts` MEASURE: set `modal: e.matches('[role=dialog],[role=alertdialog]')`.
3. `docs/qa/resolutions.md`: change the rule to "sections and the dialogue box lie inside the canvas box; modal dialogs only need to stay inside the window".
Fails first (resolutions.test.ts): (1) canvas 390x219 at top 312, viewport 390x844, modal overlay top 100 height 600: no "outside the canvas box" entry. (2) the same box without modal still reports it. (3) a modal taller than the viewport still reports "leaves the viewport".
