/**
 * One ShaderMaterial per cast member: soft body glow, cool rim light and the face drawn
 * by maths in the fragment shader (no texture). The face looks down +Z in object space.
 */
import type { ThreeModule } from '../ThreeStage';
import { CAST_LOOKS, type CastLook } from './castLooks';

/**
 * Harry's bow tie in 3D: the style bible's dark tie, edged with white in the shader. The shader
 * writes gl_FragColor without colorspace_fragment, so the uniform is built with
 * LinearSRGBColorSpace to pass these raw values through unconverted.
 */
export const BOWTIE_NAVY = 0x2b3a67;

/** The violet of the 2D tie, which castGlyph.ts still draws; its test reads this. */
export const BOWTIE_COLOUR: number = CAST_LOOKS.garry.body;

/**
 * How far a speaking body mixes towards white (at uGlow = 1). Below 1, so the body mix itself
 * never clips; the rim light added after it can pass 1.0 at the very edge.
 */
export const SPEAK_LIFT = 0.25;

export const CAST_VERTEX_SHADER = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalView;
varying vec3 vViewDir;
void main() {
  vObj = position;
  vNormalView = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const CAST_FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uBody;
uniform float uEyes;
uniform float uBlush;
uniform float uOpen;
uniform float uAccessory;
uniform vec3 uBowtie;
uniform float uGlow;
uniform float uAnimal;
uniform float uSad;
varying vec3 vObj;
varying vec3 vNormalView;
varying vec3 vViewDir;

float ellipse(vec2 p, vec2 c, vec2 r) {
  vec2 q = (p - c) / r;
  return 1.0 - smoothstep(0.92, 1.0, length(q));
}

// A closed eye: a stroke with round ends, sagging in the middle. p is from the eye's centre.
float lidCurve(vec2 p, float halfWidth, float depth, float thick) {
  float x = clamp(p.x, -halfWidth, halfWidth);
  float t = x / halfWidth;
  float y = depth * (t * t - 0.5);
  return 1.0 - smoothstep(thick - 0.008, thick + 0.008, length(p - vec2(x, y)));
}

void main() {
  vec3 n = normalize(vNormalView);
  // Warm key light from upper left, one soft shadow step.
  float lit = dot(n, normalize(vec3(-0.5, 0.6, 0.6)));
  float shade = mix(0.8, 1.0, smoothstep(-0.45, 0.55, lit));
  // The fully lit side is exactly the palette colour.
  vec3 col = uBody * shade;
  // Speaking: the body mixes towards white (uGlow 0..1), before the face is drawn over it.
  col = mix(col, vec3(1.0), ${SPEAK_LIFT.toFixed(2)} * uGlow);
  // Cool rim light on the lower right, away from the key light; all round while speaking.
  float edge = pow(1.0 - clamp(dot(n, normalize(vViewDir)), 0.0, 1.0), 2.5);
  float away = smoothstep(-0.2, 0.7, dot(n.xy, vec2(0.6, -0.8)));
  float rim = edge * mix(away, 1.0, uGlow);
  col += vec3(0.55, 0.7, 1.0) * rim * 0.45;

  vec3 p = normalize(vObj);
  // An ear (uAnimal 2) has no face of its own.
  float front = step(0.0, p.z) * (1.0 - step(1.5, uAnimal));
  vec2 f = p.xy;
  float open = max(uOpen, 0.08);
  // Nearly closed, the eye gives way to a curved lid. Exactly 0 while it is open.
  float closed = 1.0 - smoothstep(0.3, 0.4, uOpen);
  vec3 ink = vec3(0.082, 0.063, 0.122);
  vec3 eyeWhite = vec3(0.953, 0.957, 0.878);
  if (uEyes < 1.5) {
    // Tachyon: one big off-white eye, about a third of the body width, black pupil.
    // Sad: an arched lid, lowest at the sides, and the pupil a little lower.
    float lidY = 0.4 - 0.15 * (f.x * f.x) / (0.34 * 0.34);
    float under = 1.0 - smoothstep(lidY - 0.008, lidY + 0.008, f.y);
    float seen = mix(1.0, under, uSad) * (1.0 - closed);
    float look = 0.19 - 0.045 * uSad;
    float outline = ellipse(f, vec2(0.0, 0.2), vec2(0.37, 0.34 * open + 0.03)) * front;
    float ring = outline * seen;
    float eye = ellipse(f, vec2(0.0, 0.2), vec2(0.34, 0.34 * open)) * front * seen;
    float pupil = ellipse(f, vec2(0.03, look), vec2(0.165, 0.175 * open)) * front * seen;
    float glint = max(ellipse(f, vec2(-0.03, look + 0.07 * open), vec2(0.058, 0.058 * open)),
                      ellipse(f, vec2(0.09, look - 0.07 * open), vec2(0.028, 0.028 * open))) * front * seen;
    col = mix(col, ink, ring);
    col = mix(col, eyeWhite, eye);
    col = mix(col, vec3(0.0), pupil);
    col = mix(col, vec3(1.0), glint);
    // The sad lid itself: a touch darker than the body, with an inked edge.
    float lidArea = outline * (1.0 - under) * uSad * (1.0 - closed);
    col = mix(col, uBody * shade * 0.94, lidArea);
    float lidEdge = 1.0 - smoothstep(0.018, 0.032, abs(f.y - lidY));
    col = mix(col, ink, lidEdge * outline * uSad * (1.0 - closed));
    col = mix(col, ink, lidCurve(f - vec2(0.0, 0.19), 0.28, 0.12, 0.042) * front * closed);
  } else {
    // Mirrored in x for the white; the pupils and glints keep one direction of light.
    vec2 m = vec2(abs(f.x), f.y);
    // Sad: each lid slants down towards the outer side.
    float lidY = 0.33 - 0.45 * (m.x - 0.3);
    float under = 1.0 - smoothstep(lidY - 0.008, lidY + 0.008, f.y);
    float seen = mix(1.0, under, uSad) * (1.0 - closed);
    float look = 0.185 - 0.03 * uSad;
    float outline = ellipse(m, vec2(0.3, 0.2), vec2(0.2, 0.22 * open + 0.028)) * front;
    float ring = outline * seen;
    float eyes = ellipse(m, vec2(0.3, 0.2), vec2(0.172, 0.22 * open)) * front * seen;
    col = mix(col, ink, ring);
    col = mix(col, eyeWhite, eyes);
    float pupils = max(ellipse(f, vec2(-0.285, look), vec2(0.105, 0.135 * open)),
                       ellipse(f, vec2(0.285, look), vec2(0.105, 0.135 * open))) * front * seen;
    col = mix(col, vec3(0.0), pupils);
    float glint = max(ellipse(f, vec2(-0.32, look + 0.055 * open), vec2(0.04, 0.045 * open)),
                      ellipse(f, vec2(0.25, look + 0.055 * open), vec2(0.04, 0.045 * open))) * front * seen;
    col = mix(col, vec3(1.0), glint);
    float lidArea = outline * (1.0 - under) * uSad * (1.0 - closed);
    col = mix(col, uBody * shade * 0.94, lidArea);
    float lidEdge = 1.0 - smoothstep(0.014, 0.028, abs(f.y - lidY));
    col = mix(col, ink, lidEdge * outline * uSad * (1.0 - closed));
    col = mix(col, ink, lidCurve(m - vec2(0.3, 0.19), 0.14, 0.07, 0.032) * front * closed);
  }
  // Smile: a thick arc with round ends below the eyes, no teeth.
  vec2 q = vec2(abs(f.x), f.y - 0.05);
  float toEnd = length(q - vec2(0.24, -0.32));
  float toArc = abs(length(q) - 0.4);
  float smile = (1.0 - smoothstep(0.032, 0.05, 0.8 * q.x > -0.6 * q.y ? toEnd : toArc)) * front;
  // Sad: a small, shallow mouth turned down.
  vec2 d = vec2(abs(f.x), f.y + 0.52);
  float frownAt = d.y > d.x ? abs(length(d) - 0.21) : length(d - vec2(0.148, 0.148));
  float frown = (1.0 - smoothstep(0.028, 0.044, frownAt)) * front;
  smile = mix(smile, frown, uSad);
  // An animal face has a muzzle and a smaller mouth of its own.
  smile *= 1.0 - step(0.5, uAnimal);
  col = mix(col, ink, smile);
  // Blush (Tera).
  float blush = max(ellipse(f, vec2(-0.5, -0.02), vec2(0.12, 0.07)),
                    ellipse(f, vec2(0.5, -0.02), vec2(0.12, 0.07))) * front * uBlush;
  col = mix(col, vec3(1.0, 0.45, 0.55), blush * 0.55);
  // Accessories: 1 bowtie (Harry, colour from the uBowtie uniform = BOWTIE_NAVY, white edge), 2 veil (Helen, pale).
  if (uAccessory > 0.5 && uAccessory < 1.5) {
    vec2 b = f - vec2(0.0, -0.72);
    float ax = abs(b.x);
    float wing = step(0.06, ax) * step(ax, 0.3) * step(abs(b.y), 0.04 + 0.2 * ax);
    float knot = ellipse(f, vec2(0.0, -0.72), vec2(0.07, 0.07));
    // A white edge all round, then the dark tie over it.
    float tie = max(wing, knot);
    float wingEdge = step(0.03, ax) * step(ax, 0.335) * step(abs(b.y), 0.075 + 0.2 * ax);
    float tieEdge = max(wingEdge, ellipse(f, vec2(0.0, -0.72), vec2(0.11, 0.11)));
    col = mix(col, vec3(1.0), tieEdge * front);
    col = mix(col, uBowtie, tie * front);
  }
  if (uAccessory > 1.5) {
    // Sheer pale veil over the top of the head with a soft scalloped hem, seen from all sides.
    float hem = 0.55 + 0.04 * sin(atan(p.x, p.z) * 9.0);
    float veil = smoothstep(hem - 0.03, hem + 0.03, p.y);
    col = mix(col, vec3(0.96, 0.94, 1.0), veil * 0.7);
  }
  // Animal face (Molly): a soft pale tummy and muzzle, a small dark nose and a little smile.
  if (uAnimal > 0.5 && uAnimal < 1.5) {
    vec3 cream = vec3(0.97, 0.86, 0.68) * shade;
    float tummy = ellipse(f, vec2(0.0, -0.84), vec2(0.5, 0.33)) * front;
    col = mix(col, cream, tummy * 0.75);
    // Two cheek puffs side by side, as on a mouse.
    float muzzle = ellipse(vec2(abs(f.x), f.y), vec2(0.13, -0.27), vec2(0.23, 0.2)) * front;
    col = mix(col, cream, muzzle);
    float nose = ellipse(f, vec2(0.0, -0.13), vec2(0.085, 0.062)) * front;
    col = mix(col, ink, nose);
    col = mix(col, vec3(1.0), ellipse(f, vec2(-0.027, -0.11), vec2(0.025, 0.018)) * front * 0.8);
    // Sad turns the little mouth over.
    vec2 s = vec2(abs(f.x), mix(f.y + 0.21, -(f.y + 0.47), uSad));
    float mouthEnd = length(s - vec2(0.107, -0.09));
    float mouthArc = abs(length(s) - 0.14);
    float mouth = 0.09 * s.x > -0.107 * s.y ? mouthEnd : mouthArc;
    col = mix(col, ink, (1.0 - smoothstep(0.022, 0.036, mouth)) * front);
  }
  // The pale inside of an ear.
  if (uAnimal > 1.5) {
    float inner = ellipse(p.xy, vec2(0.0), vec2(0.7)) * step(0.0, p.z);
    col = mix(col, vec3(0.95, 0.7, 0.62) * shade, inner);
  }
  // Speaking: a little extra rim.
  col += vec3(0.55, 0.7, 1.0) * rim * 0.25 * uGlow;
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Builds the material for one cast member. The caller owns it and must dispose it. `ear` builds
 * the one for an animal's ears: the same fur and light, a pale inside and no face.
 */
export function createCastMaterial(
  three: ThreeModule,
  look: CastLook,
  part: 'body' | 'ear' = 'body',
): InstanceType<ThreeModule['ShaderMaterial']> {
  return new three.ShaderMaterial({
    vertexShader: CAST_VERTEX_SHADER,
    fragmentShader: CAST_FRAGMENT_SHADER,
    uniforms: {
      // The shader has no colour-space conversion, so palette colours are passed raw.
      uBody: { value: new three.Color().setHex(look.body, three.LinearSRGBColorSpace) },
      uEyes: { value: look.eyes },
      uBlush: { value: look.blush ? 1 : 0 },
      uBowtie: { value: new three.Color().setHex(BOWTIE_NAVY, three.LinearSRGBColorSpace) },
      uOpen: { value: 1 },
      uGlow: { value: 0 },
      // The `sad` mood: 0 the usual face, 1 sad.
      uSad: { value: 0 },
      uAccessory: { value: look.accessory === 'bowtie' ? 1 : look.accessory === 'veil' ? 2 : 0 },
      // 0 a plain orb, 1 an animal face, 2 an animal's ear.
      uAnimal: { value: part === 'ear' ? 2 : look.animal ? 1 : 0 },
    },
  });
}
