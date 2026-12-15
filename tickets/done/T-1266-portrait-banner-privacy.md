---
id: T-1266
title: Portrait banner covers the Privacy link until dismissed
kind: code
chapter: none
status: dropped
priority: low
size: S
model: sonnet
depends: [T-1240]
files: [index.html]
---
## Goal
Headless Chrome at 360x640 (master e1f78990, screenshots in ~/.scratch/qa/dialogue-layout/) shows the "works best sideways" banner covering the #privacy-link while it is up. Check whether the banner's OK dismisses it and the link is then reachable; if so this is fine and the ticket can be dropped. Otherwise decide (owner) whether the banner should sit above the link. Draft: the banner wording and placement are the owner's.

Owner said "you decide" (2026-12-15). Decision: verify first. If the banner OK dismisses it and the link is then reachable, drop the ticket (report, make no change). If not, lift the banner clear of the link by layout only (no wording change). Runs after T-1240 because both edit index.html.

Dropped: the banner OK button dismisses it and the Privacy link is then reachable (checked by reading index.html, T-1240 builder run). Nothing to fix.
