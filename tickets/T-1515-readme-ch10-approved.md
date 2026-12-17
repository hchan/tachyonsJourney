---
id: T-1515
title: README: chapter 10 heading says approved
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [README.md]
---
## Goal
The owner approved chapter 10 and allowed exactly two README lines to change (2026-12-17). Edit only lines 161-162:
- "# Chapter 10 - The Runaway Galaxies (draft for owner)" becomes "# Chapter 10 - The Runaway Galaxies"
- "Draft written by delegation, awaiting owner approval." becomes "Written by delegation, approved by the owner (2026-12-17)."
Change nothing else in README.md. Check docs/story/CHAPTERS.md or CLAUDE.md quote the old heading (`git grep -n "draft for owner" -- docs CLAUDE.md src`) and report hits without editing them.
