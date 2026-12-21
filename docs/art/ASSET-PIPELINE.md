# Asset pipeline: from a finished GLB to a model in the game

Scope: the Mac side of the AI art pipeline. It covers what checks, imports and loads a 3D model once the GPU PC has produced it. Source: `tools/ci/glb-budget.ts`, `glb-read.ts`, `art-provenance.ts`, `asset-licences.ts`, `asset-manifest.ts`, `art-import.ts`, `src/three/assets/*` (T-0165 to T-0169, T-0172). Status: exists.
The PC side (concept, cutout, image to 3D, Blender cleanup, optimise, sprite bake) is described in [GPU-ART.md](GPU-ART.md). The stage scripts exist in `tools/gpu/stages/`. Only the concept stage has run on the PC; cutout, mesh, cleanup and sprites have not.
The transport that carries jobs is in [GPU-TRANSPORT.md](GPU-TRANSPORT.md).

No host, IP, user name, key or token appears here. The PC is always reached through the ssh alias `<gpu-host-alias>` held in the gitignored `local.json` file in `tools/gpu`.

## 1. The flow

```
PC (WSL, RTX 4060)                                Mac (this repo)
  concept (has run) -> cutout -> image to 3D (scripts exist, not run on the PC)
  Blender cleanup.py: normals, decimate,
    recentre, one material, GLB (scripts exist, not run on the PC)
  gltfpack or gltf-transform via npx: meshopt,
    texture resize (planned; not repo dependencies, not run)
        |  fetched with tools/gpu/cli.ts
        v
  ~/.scratch/tj-art/<job-id>/ (never committed)
        |  owner approves; writes provenance.json
        v
  node tools/ci/art-import.ts <file.glb> <provenance.json>
        -> public/assets/models/<chapter-id>/<name>.glb
        -> art/provenance/models/<chapter-id>/<name>.glb.json
        -> public/assets/LICENSES.md row (ai-generated-unreviewed)
        -> src/three/assets/modelManifest.ts (regenerated)
  owner adds the art id to src/three/assets/artCatalog.ts
  a stage creates an ArtSlot: procedural placeholder, model fades in
```

Decimation, texture resizing and compression all happen on the PC. The Mac never changes a GLB: it only checks it and refuses one that is over budget. The PC tools (Blender, gltfpack, `@gltf-transform/cli`) are run there with `npx` or from the Blender tarball and are not dependencies of this repo.

## 2. Budgets (`tools/ci/glb-budget.ts`)

**Owner to confirm.** The numbers are constants in the file; [GPU-ART.md](GPU-ART.md) section 4 explains them.

| Tier  | Triangles | Texture, longest side |
| ----- | --------- | --------------------- |
| hero  | 15,000    | 1024 px               |
| prop  | 5,000     | 512 px                |
| crowd | 1,000     | 512 px                |

- The tier comes from the file name (`hero`, `crowd`, else prop).
- One scene, no external buffer or image `uri`, no NaN or Infinity in vertex data, bounding box between 0.001 and 10 units.
- `validateTotals` checks 1.5 MiB per chapter and 6 MiB for the whole game. It runs when the CLI is given a directory (`node tools/ci/glb-budget.ts [dirOrFile]`, default is the models folder under `public/assets`); `art-import.ts` checks only the single file, not the totals, so run the CLI over the folder after an import. Exit 0 good, 1 violation, 2 not a GLB. `gate` ends with this CLI over the default folder, so the folder-wide totals check runs in every gate.

## 3. Provenance and licence rows

- `art/provenance/README.md` holds the manifest schema. `art-provenance.ts` checks one manifest: sha256 matches the file, prompt, seeds, concept hash, `approvedBy` is `owner`, each stage names a model or tool on the allow-list with the matching licence, and no host, IP, path or token appears. The deny-list (Hunyuan3D, FLUX.1 dev, BRIA RMBG) is always an error.
- `asset-licences.ts` writes rows for `public/assets/LICENSES.md` through `aiRow` and `appendRow`. A new row always has status `ai-generated-unreviewed`. Only the owner's interactive `review` command moves it to `cleared`; it refuses in CI, in an agent session and without a terminal. The licence test and `art-import.ts` use the same parser (T-0167).
- `corepack pnpm scan` runs `art-provenance.ts` over the `3d` and `sprites` folders under `public/assets`. GLBs live in the `models` folder under `public/assets`, so that scan does not see them; they are checked once, at import. (planned: scan `models/` too)

## 4. Importing one model (`tools/ci/art-import.ts`)

```
node tools/ci/art-import.ts <file.glb> <provenance.json> [--root <repoRoot>]
```

- The provenance `asset` field decides the destination: `models/<chapter-id>/<name>.glb`. `<chapter-id>` is one id from the chapter registry, or several joined with `+` for a model shared by chapters. An unknown chapter id is refused.
- Order: read the provenance, validate the GLB against its tier, check the provenance, refuse a file already imported, build the licence row. If any step reports a problem, nothing is written. Only then it copies the GLB, writes the manifest, appends the row and regenerates the model manifest.
- Exit 0 imported, 1 refused (one line per problem on stderr), 2 usage.
- Tests pass a temporary `--root`, so they never touch the real `LICENSES.md`.

## 5. The model manifest

`node tools/ci/asset-manifest.ts [--check] [publicDir]` reads every `.glb` in the `models` folder under `public/assets` and writes `src/three/assets/modelManifest.ts`: for each model an id, path, tier, chapters, bytes, triangles, sha256 and status (`ok` or `over-budget`). The output is sorted and has no timestamps, so it is stable. `--check` exits 1 when the file has drifted from the disk. `art-import.ts` regenerates it after an import; do not edit it by hand. Today it holds no models. The module also exports `modelUrl(id)` (base URL plus path; throws for an unknown id) and `chapterBytes(chapterId)`.

## 6. Loading at runtime (`src/three/assets/`)

- `GltfAssets.ts`: `loadGltf(stage, url)` imports `GLTFLoader` lazily so the main chunk does not grow, and sets the meshopt decoder, so compressed models load. Every geometry, material and texture of the result is handed to the stage (`adopt`), so the stage's `dispose()` frees them, once each. A result that arrives after the stage is disposed is freed at once.
- `artCatalog.ts`: `ART_CATALOG` maps an art id (the ids a chapter's art manifest uses) to a model id in the model manifest. It is empty, so the game ships with zero AI assets.
- `ArtSlot.ts`: one place in a stage where art goes. It builds a procedural placeholder at once, then tries to load the catalogued model. On success the model fades in (400 ms, driven by the time passed to `update()`, no fade under reduced motion) and the placeholder is hidden; the stage still owns and frees it. A missing catalog entry, a failed load or an 8 second timeout keeps the placeholder and logs one `console.warn`. Nobody is blocked: the game is complete without any model.
- No stage creates an `ArtSlot` yet. (planned: first use with the T-0119 acorn)
- Tests assert that `renderer.info.memory` returns to its earlier value in the loaded, failed, late-after-shutdown and empty-catalog cases, as `CLAUDE.md` requires.

## 7. Not built or not run yet

- Real runs of the other PC stage scripts (`cutout.py`, `mesh.py`, `cleanup.py`, `sprites.py` and the two Blender scripts in `tools/gpu/stages/`): they exist with unit tests but have not run on the PC `(planned)`. `concept.py` has run (see [GPU-ART.md](GPU-ART.md)). The optimise step (gltfpack or gltf-transform) is not built `(planned)`.
- Importing sprite atlases, and a sprite budget check.
- The smoke asset, the acorn (T-0119), which needs the owner at the PC. Its concept step was tried (five batches) and gave nothing usable; the rest of the smoke job is still open.
