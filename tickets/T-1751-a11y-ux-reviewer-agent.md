---
id: T-1751
title: Add the a11y-ux-reviewer agent
kind: process
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [.claude/agents/a11y-ux-reviewer.md, docs/ACCESSIBILITY.md]
---
## Goal
`docs/ACCESSIBILITY.md` marks an `a11y-ux-reviewer` agent as `(planned)` (gap 5, and around line 175), so accessibility passes cannot record a reviewer verdict. Write the agent, modelled on the existing `.claude/agents/*.md` reviewers (same front-matter shape, read-only tools Read, Grep, Glob, Bash). It checks: readable text is DOM text, `prefers-reduced-motion` and the in-game setting are respected, flashes at most 3 per second with no large saturated red flashes, Escape works in every modal, focus order and visible focus, tap-target size, no game over. Then update the doc lines so they describe the agent as existing.

## Acceptance
- `corepack pnpm docs:planned` (if that script exists; otherwise grep) shows the doc no longer lists the agent as planned or missing.
- Gate: pc-secrets, test, lint.

## Notes / DO NOT
- Do not edit CLAUDE.md or settings files.
