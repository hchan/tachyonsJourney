---
id: T-1706
title: Prop prompt template and prop negative prompt for concept art
kind: art
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [tools/gpu/stages/concept.py, tools/gpu/stages/test_stages.py, docs/art/STYLE-BIBLE.md]
---
## Goal
The style bible's section 8 template is written for characters ("A cute friendly [subject] ... [face or pose] ... full body"). Used for a prop (the ch08 acorn), SDXL kept adding faces. Asking for an "object study" instead made it photoreal. Add a prop variant:
- In `docs/art/STYLE-BIBLE.md` section 8, add a second fenced "Prop prompt" template: "A single [object] game prop, [colour name and hex], [shape notes], soft rounded toy-like shapes, thick simple forms, inanimate object, three-quarter view, centred, whole object in frame, plain flat light-grey background, soft toon lighting, clean flat colour regions, children's educational game art, readable silhouette". Add a fixed prop negative prompt: the character negative plus "face, eyes, mouth, smile, character, mascot, cartoon creature, pedestal, stand".
- In `concept.py`, add `NEGATIVE_PROP` with exactly that text. Pick it when `job.get("kind") == "prop"`; any other value or no value keeps `NEGATIVE`. Record the chosen negative in the manifest params as today.

## Acceptance
- [ ] Fails first: `test_stages.py` asserts `NEGATIVE_PROP` contains "face" and "mascot", that it contains every comma-separated term of `NEGATIVE`, and that a helper (for example `pick_negative(job)`) returns `NEGATIVE_PROP` for `{"kind": "prop"}` and `NEGATIVE` for `{}` and `{"kind": "character"}`.
- [ ] `python3 -m unittest discover -s tools/gpu/stages -p 'test_stages.py'` passes, or reports the heavy-import tests as skipped. Note which in the report.
- [ ] The text in the style bible matches `concept.py` word for word.
- [ ] `node tools/ci/pc-secrets.ts`, `corepack pnpm test`, lint and typecheck pass.

## Notes / DO NOT
- Do not change `NEGATIVE` (the character negative) or the character template.
- No host, user or path of the GPU PC anywhere.
