---
id: T-1377
title: Raise engines.node to >=22.18 for import.meta.main
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [package.json]
---
## Goal
import.meta.main needs Node 22.18 or newer. Set engines.node to >=22.18 in package.json (no other dependency change). Check any test or doc that asserts the engines string and update only that.
