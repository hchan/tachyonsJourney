---
id: T-1479
title: ACCESSIBILITY.md lists all four text sizes
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/ACCESSIBILITY.md]
---
## Goal
docs/ACCESSIBILITY.md ~l.67 says 'Text size (Normal, Large, Huge)'; SettingsPanel.ts:22-28 offers four options including 'Biggest (200 %)', which line 13 of the same doc already mentions. Make the line say 'Normal, Large, Huge, Biggest (200 %)'.
Docs only: no code, test or ticket-status edits. Docs describe only what exists. No host, IP, alias or user details. Run the doc tests that read the file named below, plus `corepack pnpm docs:planned`, then the gate; run docs-reviewer-style checks on your own diff (links, paths, commands exist).
