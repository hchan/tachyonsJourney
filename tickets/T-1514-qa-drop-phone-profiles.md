---
id: T-1514
title: QA matrix: drop the phone and tablet-portrait profiles
kind: tooling
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/resolutions.ts, tools/qa/resolutions.test.ts, tools/qa/resolutions-doc.test.ts, tools/qa/suites/matrix.ts, tools/qa/suites/matrix.test.ts, docs/qa/resolutions.md]
---
## Goal
Owner decision 2026-12-17: phone and tablet-portrait are out of scope, so the remote matrix must stop failing on them (it failed on 768x1024 pause, 844x390 title x2).
- Remove the `768x1024`, `390x844` and `844x390` profiles from the matrix resolution list in tools/qa/resolutions.ts. Keep the desktop and 1024x768 profiles.
- Remove matrix.ts code that exists only for those profiles (the extra Settings and mini-game screens at 390x844, the dialogue-sheet exemption) if nothing else uses it. Leave the landed game code (DialogueBox sheet, isPortraitPhone) untouched.
- Update the tests and docs/qa/resolutions.md to match (the doc says only what exists; note the phone profiles were dropped on the owner's decision).
- If another file under tools/ or src/ names these profiles (`git grep -n "390x844\|844x390\|768x1024" -- tools src docs`), stop and report it instead of editing it.
No QA suite is run by the builder; tests must not start Chrome.
