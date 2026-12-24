# Style bible

> Status: planned. Nothing here is generated yet; no AI-made art exists in the repo (2026-11-30, T-0112). The owner approved the palette and the Tachyon face rules as written, directly in conversation on 2026-12-01.

Scope: the look of Tachyon's Journey for ages 9 to 13, as one set of rules that concept prompts, hand cleanup, Blender renders and the `art-director` agent ([.claude/agents/art-director.md](../../.claude/agents/art-director.md)) all use. It expands section 2 of [GPU-ART.md](GPU-ART.md). What to make, per chapter: [ASSET-LIST.md](ASSET-LIST.md). Who the characters are: [../story/CAST.md](../story/CAST.md). The pipeline steps that make the art are `(planned)` in GPU-ART.md.

## 1. Shape language

- Soft, round, toy-like. Thick shapes with generous curves; the particle cast are glowing orbs.
- No thin spikes, sharp teeth, claws, blood, gore, realistic skin or scary silhouettes. Dinosaurs and the black hole are awe, not horror.
- One idea per silhouette: a character must be recognisable as a flat black shape at 128 px.
- Scientific objects (planets, stars, black holes) stay simple and honest: clean shapes, no decoration that looks like a fact but is not.

## 2. Palette

Each character owns one hue that also teaches something. Hex values are starting points; the owner approves them.

| Who or what | Colour | Hex | Why |
|---|---|---|---|
| Tachyon (Terry) | Yellow | `#F4F32D` | Sampled from the legacy sprite `public/assets/img/spritemap/tachyonWatching.png` (most common body pixel) |
| Tachyon eye white | Off-white | `#F3F4E0` | Same sprite |
| Tachyon pupil and mouth | Black | `#000000` | Same sprite |
| Girl Tachyon / Tera | Warm pink-violet | `#E58AC8` | Her own hue, apart from Garry's violet (proposal) |
| Harry and Helen | Pale blue (hydrogen) | `#A9D4F5` | Hydrogen; one hue for the pair, accessories tell them apart |
| Garry (gamma ray) | Violet | `#8A4DFF` | Gamma ray, high energy |
| Garry (green light, from ch04) | Green | `#3DDC5A` | Visible light he becomes; matches the ch04 colour-pick game |
| Ingrid the Infrared | Warm orange | `#E08A2E` | Infrared. Ingrid speaks in ch10, an approved chapter (T-0040 closed) |
| Molly | Warm brown | `#A8763E` | Small furry mammal |
| Space background | Deep blue-black | `#0B0E2A` | Keeps glow readable |
| Outline | Near-black | `#15101F` | Sprite outline, see section 5 |

Rules:

- Garry changes from violet to green once, in ch04; never show both at full strength together in one flash.
- Bow tie (Harry) and veil (Helen) use white `#FFFFFF` and a dark tie `#2B3A67`. They are the only fixed pair differences.
- Planets, the Sun and Earth are procedural and take their colours from their own data, not from this table.

## 3. Faces

- Tachyon has one big off-white eye with a black pupil and a hand-drawn black smile, as in `tachyonWatching.png`. Never add a second eye. The eye is about a third of the body width.
- Expressions needed: watching, smiling, screaming (the ch01 Big Bang; keep it fade-based, see section 7), sad, determined. Eyes stay readable at 128 px: pupil position carries the emotion.
- The rest of the cast are orbs with faces drawn on a 2D sheet: big round eyes (two for them), simple mouth, no nose, no teeth. Tera: shy blush and a playful wink. Harry and Helen: wide, happy.
- Faces are expression sheets on a procedural body (route F in ASSET-LIST.md). The owner cleans each sheet by hand after the concept.
- Molly and the dinosaurs: friendly, rounded animal faces; dinosaurs look curious, not hunting.
- Never a realistic human face. The ch09 scientist is a generic, friendly, stylised figure and not a likeness of any real person, Einstein included (section 9).

## 4. Lighting

- Toon or soft-lit: flat colour regions with one soft shadow step. Emissive glow on particles only.
- One warm key light from upper left, a cool rim light. GLBs carry no baked outline; the shader adds a rim light.
- No photoreal textures, no film grain, no lens flare, no strobing glow.

## 5. Outline

- Sprites: a dark outline, 2 to 3 px at 256 px frame size (Blender Freestyle or inverted hull), colour `#15101F`.
- GLBs: no outline; rim light instead.
- Procedural objects (planets, black hole): no outline.

## 6. Camera for concepts

- Three-quarter front view at eye level, one centred object, plain flat background, full body in frame. Image-to-3D works best this way.
- Props: same view, slightly from above.
- Face sheets: straight-on, one expression per cell.

## 7. Accessibility

- Readable at 128 px on a phone: check every candidate at that size, and as a flat silhouette.
- No large saturated red. Saturated reds (hue about 345 to 20 degrees, saturation above 70 percent) cover at most a small accent area. Ingrid's body is warm orange `#E08A2E` (as in `castLooks.ts`), not a deep red-orange, so it keeps clear of large saturated red.
- Contrast: character body against background at least 3 to 1.
- Nothing flashes more than 3 times a second; glow pulses are slow. Fade, do not cut. See [../../CLAUDE.md](../../CLAUDE.md) (Kids, safety and accessibility), `.claude/rules/three-render.md` and [../ACCESSIBILITY.md](../ACCESSIBILITY.md).
- Colour never carries meaning alone: ch04 colour-pick needs a second cue (shape, sparkle or label); Harry and Helen differ by accessory.
- Every art file has an alt text or a caption in DOM text; text is never baked into the picture.

## 8. Prompt template

Fill the brackets; keep the rest word for word so results stay comparable. Record the final prompt, negative prompt and seed in the provenance manifest ([GPU-ART.md](GPU-ART.md) section 7, `(planned)`).

```
Prompt:
A cute friendly [subject], [colour name and hex], soft rounded toy-like shapes,
thick simple forms, [face or pose], three-quarter front view at eye level,
centred, full body, plain flat light-grey background, soft toon lighting,
clean flat colour regions, children's educational game art, readable silhouette

Negative prompt (fixed, do not edit per asset):
photorealistic, realistic skin, gore, blood, scary, creepy, sharp teeth, claws,
thin spikes, text, watermark, signature, logo, brand name, celebrity, real person,
likeness of a real person, human face, extra eyes, multiple characters, cropped,
busy background, film grain, lens flare, nsfw
```

Prop prompt (for objects such as the ch08 acorn; the character template makes SDXL add faces):

```
Prompt:
A single [object] game prop, [colour name and hex], [shape notes],
soft rounded toy-like shapes, thick simple forms, inanimate object,
three-quarter view, centred, whole object in frame, plain flat light-grey
background, soft toon lighting, clean flat colour regions, children's
educational game art, readable silhouette

Negative prompt (fixed, do not edit per asset; used when the job has "kind": "prop"):
photorealistic, realistic skin, gore, blood, scary, creepy, sharp teeth, claws,
thin spikes, text, watermark, signature, logo, brand name, celebrity, real person,
likeness of a real person, human face, extra eyes, multiple characters, cropped,
busy background, film grain, lens flare, nsfw, face, eyes, mouth, smile,
character, mascot, cartoon creature, pedestal, stand
```

For Tachyon the subject line must say "a round yellow glowing particle with one big eye".

Image to image: a concept job may set `init_image` (one of its own inputs) and `strength` (0.3 to 0.9, default 0.6) to start from a reference picture. The reference must be made in this repo (a procedural render or a drawing by us), never someone else's picture (section 9).

## 9. Forbidden

- Naming a living artist, studio, franchise, character from someone else's work, or brand in a prompt, a file name or a manifest.
- Feeding someone else's picture as a reference. The owner's own legacy sprites may be used once he confirms in writing they are his.
- Any real-person likeness, Einstein included; the ch09 scientist is generic. Naming Einstein in story text is a separate owner decision.
- Community checkpoints or LoRAs trained on named artists or franchises; models on the deny list in GPU-ART.md section 5.
- Logos, real brands, real flags and real-world symbols in the picture.
- Anything scary or violent for ages 9 to 13, and any "you lose" imagery (see [../NO-GAME-OVER.md](../NO-GAME-OVER.md)).

## 10. Open points for the owner

- Approve the palette in section 2 and the Tachyon face rules in section 3.
- Confirm the Tera pink-violet and Garry violet are different enough on screen.
- Confirm in writing that the legacy sprites are his, so they can be used as references.
