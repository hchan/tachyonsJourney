---
id: T-1102
title: Test: FactCardView destroyed before glossary loads adds no word list
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/FactCardView.test.ts]
---
## Goal
Mirror the ChapterRecapCard test 'adds nothing and does not throw when destroyed before the import resolves': controlled glossary promise, destroy, resolve, await wordsReady, assert no 'Words on this card' list and no throw. Acceptance: removing the !this.destroyed guard turns it red; restore it; gate green.
