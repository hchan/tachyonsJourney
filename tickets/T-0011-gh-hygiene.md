---
id: T-0011
title: GitHub hygiene: dependabot, PR template, docs-link workflow
kind: ci
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0009]
files: [.github/dependabot.yml, .github/pull_request_template.md, .github/workflows/docs-links.yml]
---
## Goal
Dependabot for npm and github-actions (weekly, grouped), a short PR template (ticket id, gate result, science and licence rows touched), and a small workflow that runs the docs link test once it exists.

## Acceptance
- [ ] Files validate; the docs workflow stays red-free on master.
