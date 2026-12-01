# Art provenance manifests

Every file under `public/assets/3d/` and `public/assets/sprites/` needs a manifest at
`art/provenance/<path under public/assets>.json`, for example `art/provenance/3d/props/acorn.glb.json`.
`node tools/ci/art-provenance.ts` (run by `corepack pnpm test`) checks them. Background: `docs/art/GPU-ART.md` section 7.

## Schema

| Field | Meaning |
|---|---|
| `asset` | Path under `public/assets`, same as the manifest path without `.json` |
| `sha256` | Hex sha256 of the asset file (must match) |
| `tier` | `hero`, `prop` or `sprite` |
| `stages[]` | One entry per tool step, in order |
| `stages[].stage` | For example `concept`, `cutout`, `mesh`, `cleanup`, `optimise` |
| `stages[].tool` | Tool name |
| `stages[].model` | Hugging Face repo id (or rembg model name), or `null` when the tool has no model; for `null` the tool name is matched instead |
| `stages[].revision` | Commit hash or version |
| `stages[].licence` | SPDX id or exact licence name; must match the allow-list |
| `stages[].licenceUrl` | Where the licence text was read |
| `stages[].checked` | Date checked, `YYYY-MM-DD` |
| `prompt`, `negativePrompt` | Text used (negative may be an empty string) |
| `seeds[]` | Integer seeds |
| `conceptSha256` | sha256 of the chosen concept image |
| `approvedBy` | Must be `owner` |
| `approvedOn` | `YYYY-MM-DD` |

## Rules

- Allow-list (constant `ALLOW_LIST` in the script): SDXL 1.0 base, FLUX.1 schnell, TripoSR, rembg u2net and isnet, BiRefNet, Stable Fast 3D, Blender, gltf-transform, gltfpack, each with its expected licence.
- Deny-list (`DENY_LIST`): Hunyuan3D, FLUX.1 dev, briaai RMBG. Always an error.
- Never put a host, IP, user name, path on the PC or token in a manifest. The check rejects obvious cases.
- Exit codes: 0 good, 1 any problem (one line each), 2 usage.
