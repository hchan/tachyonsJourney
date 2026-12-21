---
id: T-1709
title: Image-to-image mode for the concept stage
kind: art
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [tools/gpu/stages/concept.py, tools/gpu/stages/test_stages.py, docs/art/STYLE-BIBLE.md]
---
## Goal
SDXL base text-to-image could not draw a usable acorn in five batches (see T-1708). Let a concept job start from a reference picture we made ourselves (for example a render of the procedural acorn), using the same SDXL base model and revision, so no new model or licence is needed.
- `concept.py`: if `job["init_image"]` is set, it must be the path of one of the job's own inputs; anything else raises `StageError`. Load it as RGB, resize it to `SIZE`, and run `StableDiffusionXLImg2ImgPipeline` (same `REPO` and revision) with `strength = job.get("strength", 0.6)`. Strength must be a number from 0.3 to 0.9, otherwise raise `StageError`. Without `init_image`, behaviour is unchanged.
- Record `init_image` and `strength` in the manifest params. The init image is already hashed because it is a job input.
- `STYLE-BIBLE.md` section 8: add one short paragraph. A reference image may be used only if it was made in this repo (a procedural render or a drawing by us), never someone else's picture (section 9).
- Keep heavy imports inside `main`.

## Acceptance
- [ ] Fails first: `test_stages.py` has tests for a helper (for example `pick_init(job)`): no `init_image` gives `None`; a path not among the inputs raises; a strength of 0.2 or 1.0 raises; a valid job returns the path and the strength.
- [ ] `python3 -m unittest discover -s tools/gpu/stages -p 'test_stages.py'` passes.
- [ ] `node tools/ci/pc-secrets.ts`, `corepack pnpm test`, lint and typecheck pass.

## Notes / DO NOT
- No new model, no new dependency, no ControlNet. Never run it on the PC from the builder.
