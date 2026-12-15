---
id: T-1261
title: Doc tests for AUDIO, UI-SCALE and PERFORMANCE
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/audioScaleDoc.test.ts, docs/AUDIO.md, docs/UI-SCALE.md, docs/PERFORMANCE.md]
---
## Goal
Model on textScaleDoc.test.ts. Every file path, setting key or function these docs name exists in src; every (planned) item has no matching implementation. Edit a doc only where a claim is false, and report it.
Tests only (docs only edited where a claim is false, and only if the ticket lists them). If a real leak or bug turns up, do not fix it: stop, report it, and give a T-new-* follow-up. Do not touch Director.ts, copy or colours. Never push.
