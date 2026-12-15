---
id: T-1184
title: Kind-words scan: cover say, label and hint sinks
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/kindWords.contract.test.ts]
---
## Goal
From the T-1180 review. The scan only counts a single-word literal passed straight to textContent, button( or aria-label, so this.say('Wrong!') or { label: 'Lost' } is missed. Add say(, label: and hint: sinks and a single-word say('Wrong!') fixture to the self-check, shown red first. Do not edit game copy. Also scan src/game/** except testing/ and report new real hits (e.g. ui/FatalMessage.ts) in an allowlist with reasons; wording is the owner's.
