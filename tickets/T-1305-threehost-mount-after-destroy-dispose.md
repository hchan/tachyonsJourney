---
id: T-1305
title: ThreeHost.mount disposes the stage before throwing after destroy
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1302]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.lifecycle.test.ts]
---
## Goal
Owner said you decide: mount and mountForScene throw after destroy() without disposing the stage they were given, so a scene finishing its load after teardown would leak that stage. Failing test first: a stage given to mount after destroy has dispose() called once, then the throw still happens. Run three-disposal-reviewer.
