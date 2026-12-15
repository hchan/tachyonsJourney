---
id: T-1141
title: Share-card meta tags in index.html
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [index.html, src/game/indexMeta.test.ts]
---
## Goal
Add og:title, og:description, og:type and theme-color. Reuse the existing <title> and <meta name=description> text verbatim (no new wording), no image, no new asset. New test reads index.html and expects og:title to equal the title and og:description to equal the description. Acceptance: the test fails before the change. Owner question for later: a share image needs art and a licence row.
