---
id: T-1350
title: ThreeHost context-loss memory and canvas state tests
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.contextLoss.test.ts]
---
## Goal
New test file reusing MemoryRenderer and TestView. Cases: unmount during a loss then restore gives baseline memory and a hidden canvas; lost then Phaser hidden then visible renders nothing until restored; destroy() during a loss removes listeners and returns memory to baseline. Must fail if onContextRestored drops its this.stage check. Test only, no src change.
