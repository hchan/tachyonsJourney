---
id: T-1302
title: ThreeHost use after destroy and domView without a layer
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.lifecycle.test.ts]
---
## Goal
New test: mount and mountForScene throw used after destroy(); domView throws when #three-layer is missing (Vitest is environment node, so stub document and restore it in afterEach); mount calls stage.resize with the host's current size. Use the existing fake renderer.
