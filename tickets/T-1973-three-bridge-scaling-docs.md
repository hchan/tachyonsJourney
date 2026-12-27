---
id: T-1973
title: Describe the slow-computer 3D rules in the three bridge doc
kind: docs
status: ready
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1963]
files: [docs/THREE-BRIDGE.md]
---

## Goal

`docs/THREE-BRIDGE.md`, "Size and pixel ratio", still says the pixel ratio comes only from the display. Since T-1963 the host also lowers it on slow frames, and turns antialiasing off where the browser draws in software.

## Acceptance

- [ ] The section gives the step factor from `src/three/renderScale.ts`, when `sync()` runs because of it, and that the step lasts until the page reloads.
- [ ] The section says how software drawing is detected and what it changes.
- [ ] Every number matches the code.
