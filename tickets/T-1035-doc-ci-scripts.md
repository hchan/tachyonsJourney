---
id: T-1035
title: Add a reference table for the tools/ci scripts
kind: docs
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md]
---
## Goal
gate-remote, no-network and glb-fixtures appear in no doc; ticketfiles, release-todo, asset-manifest, glb-read in only one. One row per script: command, purpose, test. Keep the doc at 150 lines or fewer.

Verify first that the gap still exists on master; if it does not, make no commit and report that.
