import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAST_LOOKS } from './castLooks';
import { BOWTIE_COLOUR, CAST_FRAGMENT_SHADER, createCastMaterial } from './castMaterial';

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

  it('passes the bowtie colour as a uBowtie uniform, not a literal in the shader', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.harry);
    const c = m.uniforms['uBowtie']!.value as THREE.Color;
    // Raw values reach the shader (no colorspace_fragment), so no sRGB-to-linear conversion.
    expect(c.r).toBeCloseTo(0.541, 3);
    expect(c.g).toBeCloseTo(0.302, 3);
    expect(c.b).toBeCloseTo(1.0, 3);
    expect(BOWTIE_COLOUR).toBe(0x8a4dff);
    expect(CAST_FRAGMENT_SHADER).toContain('uniform vec3 uBowtie');
    expect(CAST_FRAGMENT_SHADER).not.toContain('0.541');
    m.dispose();
  });

  it('passes the body colour raw, matching how uBowtie is built', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.garry);
    const body = m.uniforms['uBody']!.value as THREE.Color;
    const bow = m.uniforms['uBowtie']!.value as THREE.Color;
    expect(body.r).toBeCloseTo(0.541, 3);
    expect(body.g).toBeCloseTo(0.302, 3);
    expect(body.b).toBeCloseTo(1.0, 3);
    expect([body.r, body.g, body.b]).toEqual([bow.r, bow.g, bow.b]);
    m.dispose();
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
});
