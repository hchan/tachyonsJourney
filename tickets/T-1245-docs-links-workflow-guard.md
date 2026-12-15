---
id: T-1245
title: docs-links.yml runs the docs link test unconditionally
kind: ci
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [.github/workflows/docs-links.yml, tools/ci/docs-links-workflow.test.ts]
---
## Goal
The step says the docs link test does not exist yet and skips when the file is missing; it exists now. Run node --test tools/ci/docs-links.test.ts directly with no if-file guard or skipping text. Fails first: new test asserts the yml has no 'if [ -f' guard and no 'skipping' text. Sole writer of the yml. Never trigger the workflow.
