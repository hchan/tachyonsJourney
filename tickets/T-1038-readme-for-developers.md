---
id: T-1038
title: Add a short "For developers" section to the root README
kind: docs
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [README.md]
---
## Goal
Owner approved the section (2026-12-14, "approve the wording"). Append at the END of README.md (after Chapter 12, leave the story untouched) a heading `# For developers` with this text, nothing more:

Tachyon's Journey is being rewritten in Phaser 4, TypeScript, Vite and Vitest, with three.js drawing behind the game. To run it: `corepack pnpm install --frozen-lockfile`, then `corepack pnpm dev`. Before sharing a change, run `corepack pnpm gate`. How the code is organised, the rules for kids' safety and accessibility, and the ticket process are in CLAUDE.md and the docs/ folder (start at docs/README.md). The old libGDX prototype lives in legacy/ for reference only.

Check every path and command named exists (docs/README.md, CLAUDE.md, legacy/, the dev and gate scripts in package.json). Run docs-reviewer-style checks: no host details, no broken links.
