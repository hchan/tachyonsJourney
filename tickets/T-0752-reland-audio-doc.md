---
id: T-0752
title: Re-land AUDIO.md harmonics doc (T-0745) with string-note routing marked done
kind: docs
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: [T-0741]
files: [docs/AUDIO.md, src/core/audio/audioDoc.test.ts]
---
## Goal
T-0745 (commit b732307) was reverted in batch 62: its docs/AUDIO.md line 33 said string-note routing through `cueRouter` was "(planned) (T-0741)", but T-0741 landed in the same batch, so `docs:planned` failed. Bring over only its two files with `git checkout b732307 -- docs/AUDIO.md src/core/audio/audioDoc.test.ts`, then describe the routing as existing (cueRouter plays `string-note-<i>` cues). StringGame does not emit them yet, so say "no scene emits them yet (planned)" without a done-ticket reference.
## Acceptance
- [ ] `node tools/ci/docs-planned.ts` exits 0.
- [ ] The audioDoc test passes and still names `harmonicFreqs`, `harmonicLayers` and the ceiling value.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not merge master into the old t-0745 branch or revert the revert.
