# GPU art pipeline (RTX 4060)

Scope: how the owner's Windows PC with an RTX 4060 (8 GB VRAM, WSL2 Ubuntu assumed) makes 3D art and sprite renders for Tachyon's Journey, and how that art gets into `public/assets/` with a licence and provenance trail. Source: tickets T-0043, T-0020, T-0058, T-0060, `docs/ASSET-LICENSES.md`, `public/assets/LICENSES.md`, ADR 0002, `docs/story/CAST.md`, `docs/story/CHAPTERS.md`, the legacy Tachyon sprites, and model licences as the planner remembers them (2026-11-30, no web check).

Status: the transport in `tools/gpu/` exists (see [GPU-TRANSPORT.md](GPU-TRANSPORT.md)), and so does the Mac side that checks and imports a finished GLB and loads it at runtime (see [ASSET-PIPELINE.md](ASSET-PIPELINE.md)); the model stack is installed on the PC and the stage scripts (concept, cutout, mesh, cleanup, sprites) exist in `tools/gpu/stages/`, and the concept stage (`concept.py`, SDXL base 1.0) has run on the PC. Cutout, mesh, cleanup and sprites have not run `(planned)`. No art has been imported, so there is no GLB and no `LICENSES.md` row. Parent ticket: T-0043.

Everything marked **VERIFY** must be checked online, on the day, by whoever does the step. Licences and model files change; the planner could not open any web page.

## 1. Decisions at a glance

- Procedural first. Planets, the Sun, Earth, Donum, the black hole, the wormhole, asteroids, star fields and the cosmic string stay procedural in three.js (shaders, noise, `PlanetStage`-style data textures) or Phaser. No AI model is used for them and no file is shipped for them.
- The particle cast (Tachyon, Girl Tachyon / Tera, Harry, Helen, Garry, Ingrid) are glowing orbs with faces. Bodies are procedural spheres or blobs; faces are 2D expression sheets. AI is used for concept pictures only, then the owner cleans the face sheets by hand. Image-to-3D adds nothing to a sphere.
- Image-to-3D is for organic or awkward shapes: Molly, the dinosaurs, the acorn, the acorn tree, plants on Donum, a stylised scientist for ch09.
- Every 3D asset also gets baked sprite renders, so the game works if ADR 0002 falls to plan B (no real-time three).
- Concept model: SDXL 1.0 base (primary) or FLUX.1 [schnell] (secondary). Image-to-3D: TripoSR (primary), Stable Fast 3D (secondary, after its licence is checked). Cleanup and sprite renders: headless Blender. Not used: Hunyuan3D (territory clause), FLUX.1 [dev] (non-commercial), BRIA RMBG (non-commercial), TRELLIS (needs about 16 GB).
- Jobs reach the PC only through the direct transport in `tools/gpu/` (ssh to an alias, then the PC's `pueue` `gpu` group, or an attached foreground `flock` command when the PC has no pueue; that lane needs the laptop awake and connected for the whole job). No host, IP, user name, key or token ever enters this repo, a ticket, a job spec or a log line.
- Every AI-assisted file gets a provenance manifest in `art/provenance/` and a row in `public/assets/LICENSES.md`, and the game states that AI tools helped.

## 2. Art direction (summary; full style bible in T-0112)

Continuity with the owner's legacy Tachyon (`public/assets/img/spritemap/tachyonWatching.png`): a flat yellow disc, one large off-white eye with a black pupil, a hand-drawn black smile. The rewrite keeps that face language and adds soft 3D shading.

- Look: soft, rounded, toy-like. Thick shapes, no thin spikes, no realistic skin or gore. Friendly faces with big eyes. Readable at 128 px on a phone.
- Shading: toon or soft-lit with flat colour regions; emissive glow on particles. No photoreal textures.
- Palette: each character owns one hue that also teaches something. Tachyon yellow; Garry gamma-ray violet that turns green when he becomes green light (ch04); Ingrid warm orange `#E08A2E` (infrared); Harry and Helen pale blue hydrogen with wedding accessories (bow tie, veil). No large saturated red areas that could flash (accessibility rule).
- Lines: dark outline on sprites (Blender Freestyle or inverted-hull), none on GLBs (the shader adds rim light instead).
- Scale and camera: three-quarter front view at eye level for concepts (image-to-3D works best on one centred object on a plain background).
- Science honesty: dinosaurs from the right era for ch08 and feathered where the evidence says so; check with `science-fact-checker`. Einstein is shown as a generic, friendly stylised scientist, not a likeness (see section 10).
- Prompt rules: never name a living artist, studio, franchise or brand; never feed someone else's picture as a reference; the owner's own legacy sprites may be used as reference once the owner confirms in writing they are his.

### Asset list (planned)

Route: P = procedural (code, no file), F = face sheet (AI concept, hand-cleaned 2D sprite sheet on a procedural body), M = image-to-3D mesh plus baked sprites, S = sprite only.

| Asset                             | Chapters                          | Route               | Notes                                                                               |
| --------------------------------- | --------------------------------- | ------------------- | ----------------------------------------------------------------------------------- |
| Tachyon (Terry)                   | all                               | P + F               | Yellow orb, one big eye; expressions: watching, smiling, screaming, sad, determined |
| Girl Tachyon / Tera               | ch01, ch12                        | P + F               | Warm pink-violet orb, shy blush, playful wink                                       |
| Harry the Hydrogen                | ch02                              | P + F + M (bow tie) | Pale blue orb; bow tie may be a small mesh                                          |
| Helen the Hydrogen                | ch02                              | P + F + M (veil)    | Pale blue orb; veil as a mesh or sprite                                             |
| Garry the Gamma Ray / Green Light | ch03 to ch06                      | P + F               | Violet orb with a wave trail; green variant from ch04                               |
| Ingrid the Infrared               | ch10 (approved)                      | P + F               | Ready to make (ch10 is approved)                                                 |
| Molly the mammal                  | ch08                              | M                   | Small early mammal, carries an acorn; walk and jump renders                         |
| Acorn                             | ch08                              | M                   | First smoke-test asset (T-0119): simple, closed, low poly                           |
| Acorn tree                        | ch08                              | M or S              | Large; may be a sprite only                                                         |
| Dinosaurs (2 or 3 kinds)          | ch08                              | M                   | Era-correct; idle and walk renders                                                  |
| Stylised scientist                | ch09                              | F or M              | Generic, not a likeness of Einstein                                                 |
| Donum plants                      | ch06                              | M                   | Two or three low plants                                                             |
| Planets, Sun, Earth, Donum        | ch05 to ch07                      | P                   | Existing `PlanetStage` approach                                                     |
| Black hole                        | ch06                              | P                   | Shader: dark disc, lensing ring, accretion glow                                     |
| Wormhole                          | ch12                              | P                   | Shader tunnel; heart shape over it is a sprite or line art                          |
| Asteroids                         | ch01, ch11                        | P                   | Noise-displaced icosahedra                                                          |
| Cosmic string                     | ch12                              | P                   | Line geometry or Phaser graphics                                                    |

## 3. Pipeline stages

Each stage is one job on the PC, writes its outputs plus a stage record, and can be rerun alone.

1. Concept: text prompt (plus optional owner sketch) to 4 to 8 candidate images, 1024 x 1024, fixed seeds. Owner (or the planned `art-director` agent, then the owner) picks one.
2. Cutout: remove the background to a transparent PNG and centre the object (rembg with an Apache-2.0 or MIT model, or BiRefNet).
3. Image to 3D: TripoSR (or SF3D) to a raw mesh with vertex colours or a baked texture.
4. Cleanup in Blender (headless, `cleanup.py` driving `blender_cleanup.py`, untested against a real Blender): fix normals, merge by distance, decimate to the budget in section 4, recentre to the origin with feet on y = 0, scale to 1 unit tall, bake vertex colour into one texture, one material, export GLB. Decimation runs here, on the PC; the Mac never decimates, it only checks.
5. Optimise: gltf-transform or gltfpack on the PC (run with `npx`, not a repo dependency), meshopt compression, texture resize to the budget, WebP or PNG textures. Meshopt decoding ships inside three (`three/examples/jsm/libs/meshopt_decoder.module.js`) and the runtime loader already sets it (`src/three/assets/GltfAssets.ts`, T-0172), so no extra runtime files. Draco and KTX2 are not used for now (they need extra decoder files shipped).
6. Sprite bake: Blender renders N angles or animation frames with a transparent background, packs an atlas.
7. Review and import on the Mac: the owner approves, then `node tools/ci/art-import.ts <file.glb> <provenance.json>` checks the GLB against the budgets, checks the provenance, and only then copies the GLB to `public/assets/models/<chapter-id>/<name>.glb`, writes `art/provenance/models/<chapter-id>/<name>.glb.json`, appends a `public/assets/LICENSES.md` row with status `ai-generated-unreviewed` and regenerates `src/three/assets/modelManifest.ts`. Details: [ASSET-PIPELINE.md](ASSET-PIPELINE.md). Sprite import has no tool yet. (planned)

Candidates and rejected outputs stay in `~/.scratch/tj-art/<job-id>/` on the Mac and are never committed.

## 4. Budgets (mobile three.js)

These are the proposed budgets, in force in code as constants in `tools/ci/glb-budget.ts` (T-0165). **Owner to confirm.** They replace the earlier, tighter numbers (5,000 hero and 2,000 prop triangles) that this page and T-0113 first proposed.

| Tier  | Triangles       | Texture (longest side) | Use                                       |
| ----- | --------------- | ---------------------- | ----------------------------------------- |
| hero  | 15,000 or fewer | 1024 px                | Molly, a dinosaur close to camera         |
| prop  | 5,000 or fewer  | 512 px                 | acorn, bow tie, plants (the default tier) |
| crowd | 1,000 or fewer  | 512 px                 | many small copies on screen               |

| Limit                          | Value             |
| ------------------------------ | ----------------- |
| Per chapter, all GLBs together | 1.5 MiB           |
| Whole game, all GLBs together  | 6 MiB             |
| Bounding box, largest side     | 0.001 to 10 units |

- The tier comes from the file name: a name containing `hero` is hero, `crowd` is crowd, anything else is prop.
- One scene per file, self-contained `.glb` only (no external `.bin` or image files, no `uri` references), no NaN or Infinity in vertex data.
- One mesh, one material, no skinning at first (animation is sprite frames or simple transforms; skinned rigs are a later decision).
- Sprites: 256 px frames (512 px for close-ups), atlas 2048 x 2048 max, PNG. (planned: no sprite check exists yet)
- These numbers are a starting point for a mid-range device; there is no phone target (dropped 2026-12-17), so headless checks and the model budgets decide.
- `gate` ends with `node tools/ci/glb-budget.ts` over the default models folder, so the folder-wide totals check (`validateTotals`, per-chapter and whole-game bytes) runs in every gate. `art-import.ts` checks only the single file, not the totals.

## 5. Models and licences

Read this as "what the planner believes", not legal advice. **VERIFY** each row on the model card and licence text before the first download, record the URL, licence version and date in the manifest, and keep a saved copy of any custom licence text with the owner's records.

| Model or tool                                                      | Stage               | Fits 8 GB?                                                                           | Licence (believed)                                                                                                                                                                                                                                                             | Verdict                                                                                                                                                                                                  |
| ------------------------------------------------------------------ | ------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SDXL 1.0 base (Stability AI)                                       | concept             | Yes, fp16 with VAE tiling or model offload                                           | CreativeML Open RAIL++-M: commercial use allowed; use-based restrictions (including on content harming minors) pass to anyone you share the model with; no claim on outputs                                                                                                    | Primary concept model                                                                                                                                                                                    |
| FLUX.1 [schnell] (Black Forest Labs)                               | concept             | Only quantised (fp8, NF4 or GGUF) with CPU offload; slow; needs plenty of system RAM | Apache-2.0                                                                                                                                                                                                                                                                     | Allowed, secondary. **VERIFY** the licence of any community quantised file (the uploader may add terms)                                                                                                  |
| FLUX.1 [dev]                                                       | concept             | Quantised                                                                            | FLUX.1 [dev] Non-Commercial License                                                                                                                                                                                                                                            | **Denied** (non-commercial licence)                                                                                                                                                                      |
| Z-Image-Turbo (`Tongyi-MAI/Z-Image-Turbo`, Tongyi-MAI)             | concept             | Card says fits 16 GB; 8 GB unverified, needs offload or quantising                   | Apache-2.0 (Hugging Face card tag, checked 2026-11-30); no attribution duty                                                                                                                                                                                                    | Allowed, bake-off candidate. Full LICENSE file not yet read                                                                                                                                              |
| FLUX.2 klein 4B (`black-forest-labs/FLUX.2-klein-4B`)              | concept             | Card says about 13 GB; 8 GB only with CPU offload or quantising, unverified          | Apache-2.0 (card tag and text, checked 2026-11-30); no attribution duty; BFL trademark limit on modified versions                                                                                                                                                              | Allowed, bake-off candidate. Full LICENSE file not yet read                                                                                                                                              |
| FLUX.2 klein 9B (`black-forest-labs/FLUX.2-klein-9B`)              | concept             | No (card says about 29 GB)                                                           | FLUX Non-Commercial License, gated. Outputs may be used commercially (s2(d)) but the model grant is non-commercial only (s1(c))                                                                                                                                                | **Denied**                                                                                                                                                                                               |
| BiRefNet weights (`ZhengPeng7/BiRefNet`, rembg `birefnet-general`) | cutout              | Yes (0.2B parameters; VRAM not stated on the card)                                   | MIT (card tag, checked 2026-11-30); LICENSE file and training-data terms not read                                                                                                                                                                                              | Primary cutout                                                                                                                                                                                           |
| Stable Diffusion 3.5 family                                        | concept             | Medium and quantised Large, maybe                                                    | Stability AI Community License (free under a revenue threshold)                                                                                                                                                                                                                | Not used unless there is a reason; adds terms                                                                                                                                                            |
| Community checkpoints and LoRAs (Civitai and similar)              | concept             | varies                                                                               | Each has its own, often restrictive; many are trained on named artists or franchises                                                                                                                                                                                           | Not used                                                                                                                                                                                                 |
| rembg with `isnet-general-use`                                     | cutout              | Yes (CPU is fine)                                                                    | Tool is MIT (README). Model weights have their own licences. `isnet-general-use` weights have no stated licence (DIS code is Apache-2.0; DIS5K data has separate terms). Never use rembg's default model `bria-rmbg` (BRIA RMBG-2.0 needs a paid agreement for commercial use) | Use `birefnet-general` instead unless the DIS weights are cleared                                                                                                                                        |
| BiRefNet                                                           | cutout              | Yes                                                                                  | MIT (believed)                                                                                                                                                                                                                                                                 | Allowed alternative                                                                                                                                                                                      |
| BRIA RMBG 1.4 / 2.0                                                | cutout              | Yes                                                                                  | Non-commercial (CC BY-NC style or BRIA's own)                                                                                                                                                                                                                                  | Not used. **VERIFY** that TripoSR's or SF3D's default background remover is not this one                                                                                                                 |
| TripoSR (Stability AI and Tripo)                                   | image to 3D         | Yes, about 6 GB                                                                      | MIT (code and weights)                                                                                                                                                                                                                                                         | Primary                                                                                                                                                                                                  |
| Stable Fast 3D (SF3D)                                              | image to 3D         | Yes, about 6 GB (believed)                                                           | Stability AI Community License; gated on Hugging Face (accept terms, token)                                                                                                                                                                                                    | Secondary, only after **VERIFY**: revenue threshold, any "Powered by Stability AI" or attribution duty, acceptable-use policy, ownership of outputs, whether a free public kids' game needs registration |
| SPAR3D                                                             | image to 3D         | Unsure                                                                               | Stability AI Community License                                                                                                                                                                                                                                                 | Not planned; same checks as SF3D if wanted                                                                                                                                                               |
| Hunyuan3D 2.x (all sizes, including 2mini)                         | image to 3D         | 2mini yes                                                                            | Tencent Hunyuan 3D Community License: excludes the EU, UK and South Korea, plus user-count limits                                                                                                                                                                              | Not used: a public web game is reachable there                                                                                                                                                           |
| TRELLIS / TRELLIS.2                                                | image to 3D         | No (about 16 GB or more)                                                             | MIT (believed)                                                                                                                                                                                                                                                                 | Not used on this card; low-VRAM forks are unverified                                                                                                                                                     |
| InstantMesh, Zero123++ and other multi-view models                 | image to 3D         | Unsure, likely over 8 GB                                                             | Mixed; some weights believed non-commercial                                                                                                                                                                                                                                    | Not used                                                                                                                                                                                                 |
| Blender 4.x                                                        | cleanup, renders    | Yes                                                                                  | GPL-3.0-or-later; your own files and renders are yours                                                                                                                                                                                                                         | Used, headless                                                                                                                                                                                           |
| gltf-transform CLI, gltfpack (meshoptimizer)                       | optimise            | CPU                                                                                  | MIT                                                                                                                                                                                                                                                                            | Used on the PC via `npx`; not a repo dependency                                                                                                                                                          |
| ComfyUI                                                            | optional concept UI | Yes                                                                                  | GPL-3.0 (tool licence; does not cover outputs)                                                                                                                                                                                                                                 | Optional for the owner's own exploring; jobs use plain Python scripts for reproducibility                                                                                                                |
| PyTorch, diffusers, transformers, accelerate                       | runtime             | -                                                                                    | BSD-style / Apache-2.0                                                                                                                                                                                                                                                         | Used                                                                                                                                                                                                     |

**rembg's default model is `bria-rmbg` (paid licence for commercial use). Always name `u2net`. Run TripoSR with `--no-remove-bg`.** Measured 2026-12-01: rembg 2.0.88 does default to `bria-rmbg`, and TripoSR's `run.py` calls `rembg.new_session()` with no model name. The `u2net` weights run on the CPU here and are the cutout model in use (section 13).

Every manifest pins each model by Hugging Face repo id and commit hash, so a later licence change on the card can be compared with the version actually used.

## 6. Job flow and secrets

```
Mac (agent or owner)                              PC (WSL2 Ubuntu, RTX 4060)
  art-job.ts builds a job spec (no secrets)  -->  (`tools/ci/art-job.ts` exists, T-0491; the 2026-12-20 concept specs were hand-written, and `art-job.ts` has not yet built a spec that ran on the PC)
  node tools/gpu/cli.ts run <spec.json>           pueue "gpu" group (or attached flock), one job at a time
                                                  runs tools/gpu/stages/<stage>.py in ~/tj-art/venv (concept has run; the other stages are `(planned)`)
  fetch results to ~/.scratch/tj-art/<job-id>/ <-- outputs + stage record (models, revisions, seeds)
  owner approves -> public/assets + art/provenance + LICENSES row
```

- The PC may be shared with another project. This repo's jobs run in the PC's own `pueue` `gpu` group (or, when pueue is not installed, an attached `flock` command) under `flock`, so two of its jobs never fight over 8 GB; the preflight also refuses to start when less than 6144 MiB of VRAM is free (the concept stage runs SDXL fp16 with model CPU offload, so one sub-model is on the GPU at a time) or, in `direct` mode, another job holds the lock. Whether a sibling project's job server must be used instead is the open recon question of T-0110 (it may be superseded by the transport). Nobody here sshes to the PC by hand except the owner.
- Connection details: the repo holds only an ssh alias, a WSL distro name and a mode, in the gitignored `local.json` file in `tools/gpu` (untracked, mode 600; owner's decision) or in the env variables `TJ_GPU_HOST`, `TJ_GPU_DISTRO`, `TJ_GPU_MODE`. The real host, user and key stay in the owner's `~/.ssh/config`. Code never prints a value and exits 97 ("not set up") when a key is missing. Precedence, exit codes and redaction are in [GPU-TRANSPORT.md](GPU-TRANSPORT.md). The earlier plan (a `TJ_JOBS_SUBMIT` variable and an env file outside the repo) is dropped.
- The Hugging Face token lives only on the PC, in the Hugging Face cache login inside WSL (`huggingface-cli login`). It is never in a job spec, an env file in the repo, a ticket or an output.
- Job specs carry: stage, script, arguments, model repo ids and revisions, seeds, prompt text, input file hashes. Nothing about the machine.
- T-0115 adds `tools/ci/pc-secrets.ts`, a test-time scan of tracked files for private IPv4 addresses, `user@address` strings, Hugging Face tokens, private key blocks and Windows user paths.

## 7. Provenance

Two records per shipped AI-assisted file:

1. `art/provenance/<path under public/assets>.json` (T-0114, schema in `art/provenance/README.md`): asset sha256; tier; for each stage the tool, model repo id, revision, licence id, licence URL, date checked; prompt and negative prompt; seeds; sha256 of the chosen concept; who approved and when. `tools/ci/art-provenance.ts` (run by `corepack pnpm scan`, so by `gate`) fails if a file in the `3d` or `sprites` folder under `public/assets` has no valid manifest, a hash mismatch, or a model outside the allow-list (or on the deny-list: Hunyuan3D, FLUX.1 [dev], BRIA RMBG). Imported GLBs live in the `models` folder under `public/assets`, which that scan does not walk; `art-import.ts` runs the same manifest check once, at import time. No AI-assisted asset exists yet.
2. A row in `public/assets/LICENSES.md` with the same five columns as today (the licence test reads column 5 as status). `art-import.ts` writes it (T-0166) with status `ai-generated-unreviewed`; the owner moves it to `cleared` by hand. Example of the old, hand-written shape (the importer's text differs: source `AI-generated; model <id>; prompt <manifest path>`, author `made in repo by <tool>`):

| File                            | Source                                                                                                                                                                                                         | Author              | Licence                                         | Status                 |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------- | ---------------------- |
| `models/ch08-example/acorn.glb` | AI-assisted on the owner's PC: concept SDXL 1.0 base (CreativeML Open RAIL++-M), cutout rembg u2net, mesh TripoSR (MIT), cleanup Blender; manifest `models/ch08-example/acorn.glb.json` under `art/provenance` | owner (AI-assisted) | owner's own output; model terms in the manifest | owner-made-unconfirmed | (illustration only) |

The row moves to `cleared` only by the owner's interactive `review` command (`tools/ci/asset-licences.ts`, refused in CI, in an agent session and without a TTY), and only when the owner confirms in writing that he generated, reviewed and accepts the file, and every model licence in the manifest has a URL and date (the six points in `docs/ASSET-LICENSES.md`).

## 8. AI disclosure

Planned wording for the credits screen (T-0059) and the project README, in plain words for 9 to 13 year olds:

> Some pictures and 3D models in this game were made with help from AI tools (Stable Diffusion XL and TripoSR), then chosen, fixed and checked by a person. The planets, stars and black holes are drawn by the game's own code.

The list of tools comes from the manifests, so it stays true. The main session should add this to T-0059's scope.

## 9. Owner at the PC: install checklist

Do these in order; tick them in T-0111 and record versions there (not host names, IPs or user names). Steps 1 to 3 are on Windows, the rest in WSL Ubuntu.

1. Update the NVIDIA Windows driver (Game Ready or Studio). Run `nvidia-smi` in PowerShell: it should show the RTX 4060 and 8 GB.
2. Check WSL: `wsl --version` and `wsl -l -v` (Ubuntu, version 2). If missing: `wsl --install -d Ubuntu`. Do not install a Linux NVIDIA driver inside WSL; the Windows driver provides CUDA.
3. Give WSL enough memory: in `%UserProfile%\.wslconfig` set `[wsl2]` `memory=` to about three quarters of the PC's RAM (FLUX offload needs a lot; SDXL and TripoSR need less). Then `wsl --shutdown`.
4. In Ubuntu: `nvidia-smi` must also show the card. `df -h ~` should show 40 GB or more free (SDXL about 7 GB, quantised FLUX plus its text encoder 15 GB or more, TripoSR and SF3D a few GB, Blender about 1 GB, plus headroom; the preflight in `tools/gpu/preflight.ts` requires 40 GB free).
5. `sudo apt update && sudo apt install -y python3-venv python3-dev git build-essential libgl1 libegl1 libxi6 libxkbcommon0 libxrender1`.
6. `python3 -m venv ~/tj-art/venv && source ~/tj-art/venv/bin/activate`, then install PyTorch with the CUDA wheel that matches the driver (**VERIFY** the current command on pytorch.org). Check: `python -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"` prints `True` and the 4060.
7. `pip install -r <repo>/tools/gpu/requirements.txt` (T-0117 pins the versions; a job uploads what it needs as inputs).
8. TripoSR: clone the official repository into `~/tj-art/TripoSR` at the commit pinned in T-0118, install its requirements in the same venv (its `torchmcubes` build needs the CUDA toolkit headers; **VERIFY** the current install notes).
9. Hugging Face: create a read-only token on the website, run `huggingface-cli login` inside WSL, paste it there and nowhere else. Personally read and accept the licence of each gated model before first use (SF3D if used). Record the licence version and date in T-0111, never the token.
10. Blender: install the current LTS for Linux from blender.org into `~/tj-art/blender` (tarball). Check `~/tj-art/blender/blender -b --version`. **VERIFY** that Cycles sees the GPU in WSL (`--cycles-device CUDA` or `OPTIX`); if not, renders fall back to CPU Cycles or to Windows Blender.
11. Node in WSL (for `npx @gltf-transform/cli` and `gltfpack`): Node 22.18 or newer.
12. Run `node tools/gpu/cli.ts preflight` until it passes, then run the smoke job in T-0119. If a sibling project's job server must be used instead (optional path, open in T-0110), tell the main session its lane name and spec format.

To switch off: remove the `local.json` file in `tools/gpu` and the ssh alias, and stop the `pueue` daemon on the PC if it is there; `rm -rf ~/tj-art`; revoke the Hugging Face token on the website.

## 10. Unsure, verify online at the time

- All licence rows in section 5, especially SF3D and the Stability AI Community License terms, and the weights licence of the rembg models.
- Z-Image-Turbo and FLUX.2 klein 4B: Apache-2.0 per the Hugging Face card tags (2026-11-30); read each repo's LICENSE file and record the commit hash. 8 GB RTX 4060 feasibility is unmeasured (cards say about 16 GB and about 13 GB); measured numbers go into T-0110 or T-0119.
- rembg `isnet-general-use` weights: no licence stated on the source repo; DIS5K dataset terms not read. Use `birefnet-general` unless cleared. BiRefNet's LICENSE file is not yet read.
- TripoSR's README does not name a background remover; confirm the pinned `run.py` never calls rembg's default `bria-rmbg`, and pass the cutout model explicitly (`--no-remove-bg`).
- Whether TripoSR's default pipeline calls a non-commercial background remover in its current version. Answered 2026-12-01: yes, `run.py` calls `rembg.new_session()` with no name, which defaults to `bria-rmbg`. Use `--no-remove-bg` (section 13).
- VRAM figures: TripoSR and SF3D about 6 GB, SDXL fits 8 GB with offload, FLUX schnell only quantised. Measured 2026-12-01 for SDXL and TripoSR (section 13); SF3D and FLUX are not measured.
- Whether TripoSR's texture-bake option exists in the pinned version; if not, Blender bakes vertex colours.
- Whether Blender Cycles (and Eevee, which needs EGL) render on the GPU inside WSL. Answered 2026-12-01: Cycles uses the GPU (CUDA) when `/usr/lib/wsl/lib` is on `LD_LIBRARY_PATH`; Eevee was not tested.
- Not applicable (2026-12-01: the PC is reached directly, section 13). Only if the optional sibling job-server path is ever used: whether that server accepts this repo's jobs, its spec format, file transfer (`--with`-style uploads), result retention, and any night-only window for bulk art jobs.
- Copyright in AI-assisted art: in some places (the US, by Copyright Office guidance) purely AI-generated material is not protected and human selection and editing matter; the UK and EU treat it differently and the rules are under review. The owner should know his protection over these files may be thin. Not legal advice.
- Disclosure law: the EU AI Act's transparency duties (from August 2026) are aimed mainly at deepfakes and generated text on public-interest matters; game art is probably outside them, but we disclose anyway. **VERIFY**.
- Personality rights: the Einstein name and likeness are commercially licensed by his estate. A generic stylised scientist avoids the question; naming Einstein in story text is a separate question for the owner.
- App-store or web-portal rules on AI content, if the game is ever listed somewhere other than its own Pages site.

## 11. Tickets

| Ticket | What                                                                                             | Status                                 |
| ------ | ------------------------------------------------------------------------------------------------ | -------------------------------------- |
| T-0110 | Read-only PC recon (originally through a sibling job server; the direct transport superseded it) | results recorded 2026-12-01            |
| T-0111 | Owner installs the stack (section 9)                                                             | results recorded; steps 3, 11, 12 open |
| T-0112 | Style bible, asset list, `art-director` agent                                                    | done                                   |
| T-0113 | GLB budget check (replaced by T-0165, `tools/ci/glb-budget.ts`)                                  | dropped                                |
| T-0114 | Provenance manifest check                                                                        | done (`tools/ci/art-provenance.ts`)    |
| T-0115 | PC secrets scan                                                                                  | done (`tools/ci/pc-secrets.ts`)        |
| T-0116 | Mac job-spec builder and submit wrapper (replaced by T-0491, `tools/ci/art-job.ts`)              | dropped                                |
| T-0117 | GPU scripts: concept and cutout                                                                  | done                                   |
| T-0118 | GPU scripts: image to 3D, Blender cleanup and sprite bake                                        | done                                   |
| T-0119 | Smoke job: the acorn as GLB and sprite, with provenance                                          | blocked (concept step tried, rest open) |

Mac side, built after the plan above: T-0165 GLB budget validator, T-0166 licence row writer, T-0167 one licence parser, T-0168 model manifest, T-0169 `art-import.ts`, T-0172 `ArtSlot` and art catalog. See [ASSET-PIPELINE.md](ASSET-PIPELINE.md).

Not ticketed yet: wiring the face sheets onto procedural bodies, and using `ArtSlot` in a real stage.

## 12. Art job builder (`tools/ci/art-job.ts`)

`buildJob({stage, inputs, prompt?, seeds?, models})` turns a request into a `JobSpec` for `tools/gpu/job.ts` (validated, with a stable `jobId`).

- Stages: `concept`, `cutout`, `mesh`, `cleanup`, `sprites`. An unknown stage throws; the CLI exits 2.
- Allowed models, and nothing else: `sdxl-base-1.0` (concept), `rembg-u2net` (cutout), `triposr` (mesh). `cleanup` and `sprites` take no model. A denied model throws.
- Each model is pinned by a hex revision (`id:revision`); a moving name such as `main` is refused. Seeds default to `[1]`.
- Every input is hashed with sha256. The spec carries a generated `job.json` (stage, prompt, seeds, model pins, input hashes) plus the inputs under `in/`, and runs `python3 stages/<stage>.py --job job.json`. The stage scripts `concept`, `cutout`, `mesh`, `cleanup` and `sprites` exist in `tools/gpu/stages/`; the job folder `tj-art/<id>/` is the working directory and stages write under `out/`. The Blender scripts (`blender_cleanup.py`, `blender_sprites.py`) are untested against a real Blender. The spec fields `python: 'art-venv'` and `env: ['HF_HOME']` are described in [GPU-TRANSPORT.md](GPU-TRANSPORT.md) section 11. Every `--input` file is read as bytes (T-1694): valid UTF-8 without NUL bytes stays a text input; anything else (a PNG, a GLB) becomes an input with `encoding: 'base64'`, which the runner decodes before upload. The `sha256` in `job.json` is over the raw file bytes either way. A single input over 16 MiB is refused with exit 2.
- CLI: `node tools/ci/art-job.ts --stage concept --prompt "..." --model sdxl-base-1.0:<revision> --seed 7 --dry-run` prints the job id and spec. `--dry-run` never reads the GPU config or opens a transport. Without it the job goes through `submit` to the alias `<gpu-host-alias>` from the GPU config; output is redacted. Tests use only `transport-mock.ts`.

## 13. Install results (2026-12-01)

The owner approved a remote install on 2026-12-01. Most of the stack had been set up earlier that day; it was checked and Blender was upgraded. No art was generated at install. Per-step detail with versions: `tickets/done/T-0111-gpu-install.md`; the recon facts: `tickets/done/T-0110-gpu-recon.md`. The art folder is `~/tj-art` on the PC (alias `<gpu-host-alias>`), not in this repo.

> **rembg's default model is `bria-rmbg` (paid licence for commercial use). Always name `u2net`. Run TripoSR with `--no-remove-bg`.**

### Measured

- Machine: RTX 4060 with 8188 MiB VRAM (7956 MiB free idle), 27 GiB RAM, 12 CPUs, 589 GB free disk.
- Stack: torch 2.14.1+cu126, diffusers 0.35.2, transformers 4.57.6, rembg 2.0.88 (u2net), TripoSR at commit `107cefdc244c39106fa830359024f6a2f1c78871`, Blender 5.2.5 LTS.
- SDXL 1024 px fp16: peak 5333 MiB allocated, 7482 MiB reserved (from the earlier smoke logs).
- TripoSR at resolution 256: peak 2378 MiB allocated, 3016 MiB reserved; model load 54 s, mesh 10 s.
- rembg on the CPU: 1.8 s per 1024 px image, warm cache.
- Both models fit in 8 GB, one at a time. Run them one after another under the GPU-lane lock, never together.

### Degraded

1. torchmcubes has no CUDA build (system CUDA 12.0 toolkit against torch cu126). A scikit-image CPU shim stands in; the cost is about 10 s per mesh.
2. onnxruntime-gpu 1.32.0 cannot load its CUDA provider (it wants CUDA 13 libraries; the venv has CUDA 12 ones), so rembg runs on the CPU.
3. Blender Cycles sees the GPU only with `/usr/lib/wsl/lib` on `LD_LIBRARY_PATH`; use the wrapper `bin/blender` in the art folder.
4. Node on the PC is 18.19.1, below the 22 that gltf-transform and gltfpack need.

### Disk use

The art folder is 18 GB: venv 7.7 GB, Hugging Face cache 8.1 GB, Blender 1.2 GB, u2net 168 MB, TripoSR 71 MB. Free space stayed at 589 GB.

### Owner steps still open

1. Optional, GPU marching cubes: install `cuda-toolkit-12-6` from NVIDIA's WSL-Ubuntu repo (not Ubuntu's `nvidia-cuda-toolkit`), rebuild torchmcubes in the venv and delete the shim.
2. Node 22.18 or newer in WSL (NodeSource repo, or a user-local tarball under the art folder).
3. Optional: `.wslconfig` `memory=` on the Windows side, only if FLUX offload is used later.
4. Decide whether to keep the earlier session's smoke outputs (an acorn image, its cutout and a mesh).
5. T-0111 steps 3, 11 and 12 stay open. No Hugging Face token or licence acceptance is needed.

Follow-ups filed: onnxruntime-gpu for CUDA 12 in the venv; torchmcubes with GPU.

## Findings from the first concept runs (2026-12-20)

- The concept stage ran five batches of four images for the ch08 acorn prop, through `node tools/gpu/cli.ts run <spec.json>`.
- Text-only prompts did not give a usable acorn.
- The character template produced faces.
- "Object study" wording produced photoreal results.
- Prop wording produced pots, egg cups or multi-object sheets.
- The prop negative prompt from T-1706 (done) removed the faces.
- The ch08 acorn keeps its procedural look (`src/three/assets/propLooks.ts`).
- An image-to-image mode is built (T-1709): `concept.py` reads `init_image` and `strength` from the job and picks the start image with `pick_init`. It has not run on the PC yet.
- For T-0119, the concept step for the acorn was tried (five batches) and gave nothing usable; the rest of the smoke job is still open.
