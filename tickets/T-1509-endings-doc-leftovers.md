---
id: T-1509
title: endings docs leftovers - canonical wording and phase 4 status
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/story/ENDINGS.md, docs/qa/resolutions.md]
---
## Goal
docs-reviewer found T-1497 left stale wording in docs/story/ENDINGS.md: line 3 "which one is canonical" becomes "the default", and its status text says phase 4 is planned but phase 4 was dropped with T-0055 (phase 3 is built), so say "the link to chapter 11 is planned; phase 4 was dropped (T-0055)"; line 11 `written` (canonical) becomes (default); line 27 "fall back to the canonical one" becomes "the default"; line 63 E5 cell "Only canonical" becomes "Only the default (Phase Transition)". Verify each against the file first. In docs/qa/resolutions.md lines ~65, 70 and 81 the rotate-hint failures are a dated snapshot that T-1503 and T-1504 fixed: annotate them as fixed (check the hint in index.html first). Docs describe only what exists.
