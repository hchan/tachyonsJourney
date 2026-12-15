---
id: T-1076
title: safeStorage: test behaviour after storage fails
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/safeStorage.test.ts]
---
## Goal
Pin current behaviour in tests: after the first real-storage throw the code keeps using memory and never calls real storage again; a throwing removeItem still removes the key from memory; a read that fails mid-session. If a test shows saved progress is lost in a way that looks wrong, do not change code: report it as a follow-up.
