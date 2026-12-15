---
id: T-1280
title: Edge-case tests for ThreeHost with fakes
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.edges.test.ts]
---
## Goal
New test file; reuse fakes in src/three/testing/memoryRenderer.ts if they fit. Cover: peekThreeHost returns null before load and after destroy(); sync() does nothing for a zero-size rect or after destroy; sync() twice with the same rect calls setSize once; unmount(otherStage) disposes that stage but leaves the shown canvas visible; mounting the same stage twice disposes nothing; clearing an occlusion reason never set does not force a render. These pin current behaviour, so prove each test goes red when its guard line in ThreeHost.ts is deleted locally (never commit the mutation, never edit ThreeHost.ts). Run three-disposal-reviewer.
