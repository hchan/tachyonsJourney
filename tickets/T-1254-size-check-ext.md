---
id: T-1254
title: size-check: classify files by extension and path
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts]
---
## Goal
measure() takes only top-level .js with case-sensitive endsWith; measureNonJs() counts .mjs, .map, .JS and JS in dist/assets subfolders as non-JS. Match extensions case-insensitively with one helper; treat .js and .mjs as JS chunks and walk subfolders (classify on the path relative to assets); exclude .map from both budgets; gzip JS only. Tests with a fake dist: a.MJS or sub/x.js over budget exits 1, a large .map changes neither total, .mjs not counted as non-js, a normal dist keeps its output. Run size on a real build and report the non-JS delta.
Never push. If a result needs a content or budget decision, allowlist or comment with a reason and report; do not edit game copy or raise a budget silently.
