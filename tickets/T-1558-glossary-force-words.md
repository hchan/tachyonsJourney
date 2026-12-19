---
id: T-1558
title: Word book gets the ch09 Force game words
kind: content
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/glossary.ts, src/story/glossary.test.ts, docs/GLOSSARY.md]
---
## Goal
The Force game uses "current", "magnetic field" and "force", but the Word book has none of them. Add three `established` entries listed for ch09 (recommended wording, owner may veto):
- "Electric current: electricity flowing along a wire."
- "Magnetic field: the invisible pull around a magnet. Outside the magnet, it points from N to S."
- "Force: a push or a pull."
Also fix GLOSSARY.md, which says "eight families": count `MiniGameFamily` in src/story/types.ts (read only) and state the real number.
## Acceptance
- Fails first: the glossary test finds the three entries for ch09.
- The existing word-count limits still pass.
- The gate is green.
