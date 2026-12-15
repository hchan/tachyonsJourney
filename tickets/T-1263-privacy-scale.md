---
id: T-1263
title: Privacy link font follows the in-game text size
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
index.html #privacy-link uses font: 0.875rem, which follows only browser font size, not the in-game text-size setting (--ui-scale, see index.html lines near 143 and 160). Use calc(0.875rem * var(--ui-scale, 1)). Make the indexCss test require --ui-scale in the rule (red first against the current rem-only rule). Check contrast.test.ts still passes; do not edit it unless it asserts the old string.
Layout and tests only: no story/science copy or colour changes. Never push.
