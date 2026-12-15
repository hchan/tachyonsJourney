---
id: T-1239
title: index.html: summary focus ring and scalable privacy-link font
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
(a) The :focus-visible rule leaves out summary: add summary. (b) #privacy-link uses font: 14px so the text-size setting does not affect it: use 0.875rem (same size at 100%). Fails first: the focus-ring test requires summary:focus-visible; a new test rejects any px font size on #privacy-link. No colour or copy changes.
