---
id: T-0010
title: GitHub workflow: build and deploy to GitHub Pages
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0009]
files: [.github/workflows/pages.yml]
---
## Goal
Manual-dispatch (and optionally push to master) build with VITE_BASE=/tachyonsJourney/ and deploy with the Pages actions; deploy job has pages: write and id-token: write only. Deploys come only from origin. The owner flips the Pages source from the old gh-pages branch to GitHub Actions; the old branch stays as an archive.

## Acceptance
- [ ] A manual run deploys a build that loads under /tachyonsJourney/.
