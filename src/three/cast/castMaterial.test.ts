import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAST_LOOKS } from './castLooks';
import {
  BOWTIE_NAVY,
  CAST_FRAGMENT_SHADER,
  createCastMaterial,
  SPEAK_LIFT,
} from './castMaterial';

describe('castMaterial', () => {
  it('is a texture-free ShaderMaterial with the look colour and eye count', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.tachyon);
    expect(m).toBeInstanceOf(THREE.ShaderMaterial);
    expect((m.uniforms['uBody']!.value as THREE.Color).getHex(THREE.LinearSRGBColorSpace)).toBe(0xf4f32d);
    expect(m.uniforms['uEyes']!.value).toBe(1);
    for (const u of Object.values(m.uniforms)) expect(u.value).not.toBeInstanceOf(THREE.Texture);
    expect(createCastMaterial(THREE, CAST_LOOKS.tera).uniforms['uBlush']!.value).toBe(1);
    expect(CAST_FRAGMENT_SHADER).not.toContain('sampler2D');
    m.dispose();
  });

  it('sets uAccessory from the look: 1 bowtie, 2 veil, 0 without', () => {
    const code = (id: keyof typeof CAST_LOOKS): unknown => {
      const m = createCastMaterial(THREE, CAST_LOOKS[id]);
      const v = m.uniforms['uAccessory']!.value;
      m.dispose();
      return v;
    };
    expect(code('harry')).toBe(1);
    expect(code('helen')).toBe(2);
    expect(code('tachyon')).toBe(0);
    expect(code('molly')).toBe(0);
    expect(CAST_FRAGMENT_SHADER).toContain('uniform float uAccessory');
  });

  it('sets uAnimal: 1 for Molly, 2 for her ears, 0 for everyone else', () => {
    for (const look of Object.values(CAST_LOOKS)) {
      const m = createCastMaterial(THREE, look);
      expect(m.uniforms['uAnimal']!.value, look.id).toBe(look.id === 'molly' ? 1 : 0);
      m.dispose();
    }
    const ear = createCastMaterial(THREE, CAST_LOOKS.molly, 'ear');
    expect(ear.uniforms['uAnimal']!.value).toBe(2);
    ear.dispose();
  });

  it('gates every animal feature behind uAnimal, so a plain orb shades as before', () => {
    expect(CAST_FRAGMENT_SHADER).toContain('if (uAnimal > 0.5 && uAnimal < 1.5) {');
    expect(CAST_FRAGMENT_SHADER).toContain('if (uAnimal > 1.5) {');
    // Both factors are exactly 1 when uAnimal is 0.
    expect(CAST_FRAGMENT_SHADER).toContain('(1.0 - step(1.5, uAnimal))');
    expect(CAST_FRAGMENT_SHADER).toContain('smile *= 1.0 - step(0.5, uAnimal);');
  });

  it('passes the bowtie navy as a uBowtie uniform, not a literal in the shader', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.harry);
    const c = m.uniforms['uBowtie']!.value as THREE.Color;
    // The style bible's dark tie, raw: no colorspace_fragment, so no sRGB-to-linear conversion.
    expect(BOWTIE_NAVY).toBe(0x2b3a67);
    expect(c.r).toBeCloseTo(0.169, 3);
    expect(c.g).toBeCloseTo(0.227, 3);
    expect(c.b).toBeCloseTo(0.404, 3);
    expect(CAST_FRAGMENT_SHADER).toContain('uniform vec3 uBowtie');
    expect(CAST_FRAGMENT_SHADER).not.toContain('0.169');
    m.dispose();
  });

  it('edges the bow tie with white, under the dark blue', () => {
    const white = CAST_FRAGMENT_SHADER.indexOf('col = mix(col, vec3(1.0), tieEdge * front);');
    const navy = CAST_FRAGMENT_SHADER.indexOf('col = mix(col, uBowtie, tie * front);');
    expect(white).toBeGreaterThan(-1);
    expect(navy).toBeGreaterThan(white);
  });

  it('passes the body colour raw, matching how uBowtie is built', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.garry);
    const body = m.uniforms['uBody']!.value as THREE.Color;
    expect(body.r).toBeCloseTo(0.541, 3);
    expect(body.g).toBeCloseTo(0.302, 3);
    expect(body.b).toBeCloseTo(1.0, 3);
    m.dispose();
  });

  it('starts every face in the default mood, with moods as uniforms of the one shader', () => {
    for (const look of Object.values(CAST_LOOKS)) {
      const m = createCastMaterial(THREE, look);
      expect(m.uniforms['uSad']!.value, look.id).toBe(0);
      expect(m.fragmentShader).toBe(CAST_FRAGMENT_SHADER);
      m.dispose();
    }
    expect(CAST_FRAGMENT_SHADER).toContain('uniform float uSad;');
    // Blended, so at uSad 0 each value is exactly the default one.
    expect(CAST_FRAGMENT_SHADER).toContain('smile = mix(smile, frown, uSad);');
    expect(CAST_FRAGMENT_SHADER).toContain('mix(1.0, under, uSad)');
  });

  it('draws a curved lid only for a nearly closed eye, so an open one is as before', () => {
    // Exactly 0 from uOpen 0.4 up.
    expect(CAST_FRAGMENT_SHADER).toContain('float closed = 1.0 - smoothstep(0.3, 0.4, uOpen);');
    expect(CAST_FRAGMENT_SHADER).toContain('float lidCurve(vec2 p');
    // Once for Tachyon's one eye, once for the pair.
    expect(CAST_FRAGMENT_SHADER.match(/col = mix\(col, ink, lidCurve\(/g)).toHaveLength(2);
  });

  it('gives each member its own material', () => {
    const a = createCastMaterial(THREE, CAST_LOOKS.harry);
    const b = createCastMaterial(THREE, CAST_LOOKS.helen);
    expect(a).not.toBe(b);
    a.dispose();
    b.dispose();
  });

  it('sets uniforms from every look and fires dispose', () => {
    for (const look of Object.values(CAST_LOOKS)) {
      const m = createCastMaterial(THREE, look);
      expect((m.uniforms['uBody']!.value as THREE.Color).getHex(THREE.LinearSRGBColorSpace)).toBe(look.body);
      expect(m.uniforms['uEyes']!.value).toBe(look.eyes);
      expect(m.uniforms['uBlush']!.value).toBe(look.blush ? 1 : 0);
      expect(m.uniforms['uOpen']!.value).toBe(1);
      let fired = 0;
      m.addEventListener('dispose', () => {
        fired += 1;
      });
      m.dispose();
      expect(fired).toBe(1);
    }
  });

  it('keeps the lit side at the palette colour: no additive lift, no speaking multiplier', () => {
    expect(CAST_FRAGMENT_SHADER).not.toContain('uBody * 0.18');
    expect(CAST_FRAGMENT_SHADER).not.toContain('1.0 + 0.3 * uGlow');
  });

  it('mixes the body towards white by SPEAK_LIFT before the face is drawn', () => {
    expect(SPEAK_LIFT).toBe(0.25);
    const mix = CAST_FRAGMENT_SHADER.indexOf('col = mix(col, vec3(1.0), 0.25 * uGlow);');
    const body = CAST_FRAGMENT_SHADER.indexOf('vec3 col = uBody * shade;');
    const eyes = CAST_FRAGMENT_SHADER.indexOf('if (uEyes < 1.5)');
    expect(body).toBeGreaterThan(-1);
    expect(mix).toBeGreaterThan(body);
    expect(eyes).toBeGreaterThan(mix);
    // The rim keeps its extra strength while speaking.
    expect(CAST_FRAGMENT_SHADER).toContain('rim * 0.45');
    expect(CAST_FRAGMENT_SHADER).toContain('rim * 0.25 * uGlow');
  });

  it('writes the body colour only in the known ways before the face is drawn', () => {
    const code = CAST_FRAGMENT_SHADER.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    const main = code.indexOf('void main()');
    const eyes = code.indexOf('if (uEyes < 1.5)');
    expect(main).toBeGreaterThan(-1);
    expect(eyes).toBeGreaterThan(main);
    // Every statement naming `col`, so compound, swizzle and helper-call writes count too.
    const touches = code
      .slice(main, eyes)
      .split(/[;{}]/)
      .map((statement) => statement.replace(/\s+/g, ' ').trim())
      .filter((statement) => /\bcol\b/.test(statement));
    expect(touches).toEqual([
      'vec3 col = uBody * shade',
      'col = mix(col, vec3(1.0), 0.25 * uGlow)',
      'col += vec3(0.55, 0.7, 1.0) * rim * 0.45',
    ]);
  });

  it('makes every speaking body brighter without clipping a channel to white', () => {
    for (const look of Object.values(CAST_LOOKS)) {
      const quiet = [16, 8, 0].map((shift) => ((look.body >> shift) & 0xff) / 255);
      // GLSL mix(c, 1.0, SPEAK_LIFT) at uGlow = 1.
      const speaking = quiet.map((c) => c + (1 - c) * SPEAK_LIFT);
      const sum = (v: number[]): number => v.reduce((a, b) => a + b, 0);
      expect(sum(speaking), look.id).toBeGreaterThan(sum(quiet));
      quiet.forEach((c, i) => {
        if (c < 1) expect(speaking[i], look.id).toBeLessThan(1);
      });
    }
  });

  it('draws the toy-like face: eye glints, an eye outline and a round-ended smile', () => {
    expect(CAST_FRAGMENT_SHADER).toContain('float glint');
    expect(CAST_FRAGMENT_SHADER).toContain('float ring');
    expect(CAST_FRAGMENT_SHADER).toContain('float smile');
  });

  it('keeps the cool rim off the lit side until the orb speaks', () => {
    expect(CAST_FRAGMENT_SHADER).toContain('float rim = edge * mix(away, 1.0, uGlow);');
  });
});
