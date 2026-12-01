import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CAST_LOOKS } from './castLooks';
import { CAST_FRAGMENT_SHADER, createCastMaterial } from './castMaterial';

describe('castMaterial', () => {
  it('is a texture-free ShaderMaterial with the look colour and eye count', () => {
    const m = createCastMaterial(THREE, CAST_LOOKS.tachyon);
    expect(m).toBeInstanceOf(THREE.ShaderMaterial);
    expect((m.uniforms['uBody']!.value as THREE.Color).getHex()).toBe(0xf4f32d);
    expect(m.uniforms['uEyes']!.value).toBe(1);
    for (const u of Object.values(m.uniforms)) expect(u.value).not.toBeInstanceOf(THREE.Texture);
    expect(createCastMaterial(THREE, CAST_LOOKS.tera).uniforms['uBlush']!.value).toBe(1);
    expect(CAST_FRAGMENT_SHADER).not.toContain('sampler2D');
    m.dispose();
  });

  it('gives each member its own material', () => {
    const a = createCastMaterial(THREE, CAST_LOOKS.harry);
    const b = createCastMaterial(THREE, CAST_LOOKS.helen);
    expect(a).not.toBe(b);
    a.dispose();
    b.dispose();
  });
});
