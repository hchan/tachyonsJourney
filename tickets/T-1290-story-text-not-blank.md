---
id: T-1290
title: Story text is never blank
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/emptyText.test.ts]
---
## Goal
New test: chapter title, era, scienceTopics, every line text and spoken, fact title/body and tip title/body are non-blank after trim; every beat has at least one line. Planted blank fails. If real data breaks a rule, list it in a KNOWN array with a comment and report it; never change story wording.
