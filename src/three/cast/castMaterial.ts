/**
 * One ShaderMaterial per cast member: soft body glow, cool rim light and the face drawn
 * by maths in the fragment shader (no texture). The face looks down +Z in object space.
 */
import type { ThreeModule } from '../ThreeStage';
import { CAST_LOOKS, type CastLook } from './castLooks';

/**
 * Bowtie colour as 0xRRGGBB. It is tied to Garry's body colour (CAST_LOOKS.garry.body): change
 * one and the bowtie follows. The shader writes gl_FragColor without colorspace_fragment, so the
 * uniform is built with LinearSRGBColorSpace to pass these raw values through unconverted.
 */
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
varying vec3 vObj;
varying vec3 vNormalView;
varying vec3 vViewDir;

float ellipse(vec2 p, vec2 c, vec2 r) {
  vec2 q = (p - c) / r;
  return 1.0 - smoothstep(0.85, 1.0, length(q));
}

void main() {
  vec3 n = normalize(vNormalView);
  // Warm key light from upper left, one soft shadow step.
  float lit = dot(n, normalize(vec3(-0.5, 0.6, 0.6)));
  float shade = mix(0.78, 1.0, smoothstep(-0.1, 0.25, lit));
  // The fully lit side is exactly the palette colour.
  vec3 col = uBody * shade;
  // Speaking: the body mixes towards white (uGlow 0..1), before the face is drawn over it.
  col = mix(col, vec3(1.0), ${SPEAK_LIFT.toFixed(2)} * uGlow);
  // Cool rim light at the edge.
  float rim = pow(1.0 - clamp(dot(n, normalize(vViewDir)), 0.0, 1.0), 3.0);
  col += vec3(0.55, 0.7, 1.0) * rim * 0.45;

  vec3 p = normalize(vObj);
  float front = step(0.0, p.z);
  vec2 f = p.xy;
  float open = max(uOpen, 0.08);
  if (uEyes < 1.5) {
    // Tachyon: one big off-white eye, about a third of the body width, black pupil.
    float eye = ellipse(f, vec2(0.0, 0.2), vec2(0.34, 0.34 * open)) * front;
    float pupil = ellipse(f, vec2(0.04, 0.2), vec2(0.13, 0.13 * open)) * front;
    col = mix(col, vec3(0.953, 0.957, 0.878), eye);
    col = mix(col, vec3(0.0), pupil);
  } else {
    float eyeL = ellipse(f, vec2(-0.3, 0.2), vec2(0.15, 0.19 * open));
    float eyeR = ellipse(f, vec2(0.3, 0.2), vec2(0.15, 0.19 * open));
    float eyes = max(eyeL, eyeR) * front;
    col = mix(col, vec3(0.953, 0.957, 0.878), eyes);
    float pupL = ellipse(f, vec2(-0.29, 0.19), vec2(0.07, 0.09 * open));
    float pupR = ellipse(f, vec2(0.31, 0.19), vec2(0.07, 0.09 * open));
    col = mix(col, vec3(0.0), max(pupL, pupR) * front);
  }
  // Smile: a thin arc below the eyes, no teeth.
  float arc = (1.0 - smoothstep(0.02, 0.045, abs(length(f - vec2(0.0, 0.32)) - 0.42)))
            * step(f.y, -0.1) * step(abs(f.x), 0.3) * front;
  col = mix(col, vec3(0.0), arc);
  // Blush (Tera).
  float blush = max(ellipse(f, vec2(-0.5, -0.02), vec2(0.12, 0.07)),
                    ellipse(f, vec2(0.5, -0.02), vec2(0.12, 0.07))) * front * uBlush;
  col = mix(col, vec3(1.0, 0.45, 0.55), blush * 0.55);
  // Accessories: 1 bowtie (Harry, colour from the uBowtie uniform = BOWTIE_COLOUR), 2 veil (Helen, pale).
  if (uAccessory > 0.5 && uAccessory < 1.5) {
    vec2 b = f - vec2(0.0, -0.72);
    float ax = abs(b.x);
    float wing = step(0.06, ax) * step(ax, 0.3) * step(abs(b.y), 0.04 + 0.2 * ax);
    float knot = ellipse(f, vec2(0.0, -0.72), vec2(0.07, 0.07));
    col = mix(col, uBowtie, max(wing, knot) * front);
  }
  if (uAccessory > 1.5) {
    // Sheer pale veil over the top of the head with a soft scalloped hem, seen from all sides.
    float hem = 0.55 + 0.04 * sin(atan(p.x, p.z) * 9.0);
    float veil = smoothstep(hem - 0.03, hem + 0.03, p.y);
    col = mix(col, vec3(0.96, 0.94, 1.0), veil * 0.7);
  }
  // Speaking: a little extra rim.
  col += vec3(0.55, 0.7, 1.0) * rim * 0.25 * uGlow;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Builds the material for one cast member. The caller owns it and must dispose it. */
export function createCastMaterial(
  three: ThreeModule,
  look: CastLook,
): InstanceType<ThreeModule['ShaderMaterial']> {
  return new three.ShaderMaterial({
    vertexShader: CAST_VERTEX_SHADER,
    fragmentShader: CAST_FRAGMENT_SHADER,
    uniforms: {
      // The shader has no colour-space conversion, so palette colours are passed raw.
      uBody: { value: new three.Color().setHex(look.body, three.LinearSRGBColorSpace) },
      uEyes: { value: look.eyes },
      uBlush: { value: look.blush ? 1 : 0 },
      uBowtie: { value: new three.Color().setHex(BOWTIE_COLOUR, three.LinearSRGBColorSpace) },
      uOpen: { value: 1 },
      uGlow: { value: 0 },
      uAccessory: { value: look.accessory === 'bowtie' ? 1 : look.accessory === 'veil' ? 2 : 0 },
    },
  });
}
