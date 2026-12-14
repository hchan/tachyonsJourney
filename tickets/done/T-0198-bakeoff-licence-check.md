---
id: T-0198
title: Licence and VRAM check for the bake-off models
kind: art
status: done
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [docs/art/GPU-ART.md]
---
## Goal
Confirm online and record in GPU-ART.md sections 5 and 10: Z-Image-Turbo and FLUX.2 klein 4B licence (Apache-2.0 expected), the exact 4B repo id, deny-list the 9B (believed non-commercial), the cutout model weights licence (isnet-general-use or birefnet-general), and expected VRAM on an 8 GB card (CPU offload likely).

## Acceptance
- [ ] Each model has licence, source URL and repo id recorded.
- [ ] 9B and FLUX.1 dev listed as denied.
- [ ] docs-reviewer clean. No host, IP, user or key in the text.
