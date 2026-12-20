---
id: T-1694
title: Art jobs can send image inputs (base64) to the GPU PC
kind: tooling
status: ready
chapter: none
parent: T-0043
priority: high
size: S
model: sonnet
depends: []
files: [tools/gpu/job.ts, tools/gpu/runner.ts, tools/ci/art-job.ts, tools/ci/art-job.test.ts, tools/ci/gpu-runner.test.ts, docs/art/GPU-TRANSPORT.md, docs/art/GPU-ART.md]
---
## Goal
T-0119 (the acorn smoke job) is blocked after the concept stage. The cutout, mesh and sprite stages need an image input (the picked concept PNG), but every job input is text: `art-job.ts` reads input files with `readFileSync(..., 'utf8')` (near line 183), `JobInput.content` is a string, and `runner.ts` writes it with `Buffer.from(i.content, 'utf8')` (near line 140). A PNG sent this way arrives corrupted.

Add binary input support:
- `JobInput` gets an optional `encoding?: 'base64'`. `validateSpec` in `job.ts` accepts only `'base64'` or no field, and rejects base64 content that does not round-trip (`Buffer.from(c, 'base64').toString('base64') === c`). The canonical spec and the job id include `encoding` when it is set, so a text input and a base64 input with the same text get different ids.
- `runner.ts` writes base64 inputs with `Buffer.from(i.content, 'base64')`, and text inputs as before.
- `art-job.ts` reads every `--input` file as bytes. A file that is valid UTF-8 without NUL bytes stays a text input. Anything else (a PNG, a GLB) becomes a base64 input. The `sha256` written into `job.json` for each input is over the raw file bytes in both cases, so the stage scripts' own hash checks still match.
- Keep a cap on input size: refuse any single input over 16 MiB (raw) with a clear message and exit 2.

## Acceptance
- [ ] Fails first: a new `art-job.test.ts` case builds a cutout job from a small PNG (a fixed byte array with a NUL byte, written to a temp dir inside the test's own temp folder) and asserts the input is base64, decodes to the same bytes, and that the `job.json` sha256 matches the raw bytes.
- [ ] `gpu-runner.test.ts`: with the mock transport, a base64 input is `put` as the decoded bytes; a text input is unchanged.
- [ ] `job.ts` validation rejects `encoding: 'hex'` and bad base64; the job id differs with and without `encoding`.
- [ ] Existing text-only jobs keep their old job ids (a test pins one known id from the current tests, unchanged).
- [ ] Docs: GPU-TRANSPORT.md (job spec section) and GPU-ART.md section 12 describe the `encoding` field and binary `--input`.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- No real GPU run, no network, no PC access. Mock transport only.
- Do not change the stage Python scripts or the allowed model lists.
- Never write the PC's host, user, IP or alias anywhere; run `node tools/ci/pc-secrets.ts` before committing.
