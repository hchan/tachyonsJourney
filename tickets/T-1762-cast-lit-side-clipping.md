---
id: T-1762
title: Pale cast bodies no longer wash out to white when lit or speaking
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-1758]
files: [src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts]
---
## Goal
code-reviewer (review of T-1758): body colours now reach the shader at full strength, but the shader still multiplies them by 1.18 (`col += uBody * 0.18`) and by up to 1.3 while speaking. Pale bodies clip: the lit side of Harry and Helen becomes pure white when they speak, so they lose their hydrogen blue and their eye whites disappear. Tera's lit side shifts too.

- Remove the 0.18 lift, so the fully lit side is exactly the palette colour.
- Replace the speaking multiplier with a mix towards white: `col = mix(col, vec3(1.0), SPEAK_LIFT * uGlow)`, with `SPEAK_LIFT` an exported constant of 0.25 written into the shader source. Apply it to the body before the face is drawn, so pupils and smile stay black and eyes keep their colour.
- Keep the rim light and its extra strength while speaking.

## Acceptance
- Fails first: the shader source no longer contains `uBody * 0.18` or `1.0 + 0.3 * uGlow`, contains the `SPEAK_LIFT` value, and applies it before the eye code.
- For every entry in `CAST_LOOKS`, computed in the test from the palette and `SPEAK_LIFT`: a speaking body is brighter than a quiet one, and any channel below 1 in the palette stays below 1.
- `uGlow` still changes the picture for every look.
- No change to `CastOrb.ts`, `castLooks.ts` or the uniforms.
- Gate green. The main session checks a headless screenshot after landing.
