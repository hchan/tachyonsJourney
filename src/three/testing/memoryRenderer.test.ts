import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MemoryRenderer } from './memoryRenderer';

function tex(): THREE.DataTexture {
  return new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
}

function sceneWith(material: THREE.Material): THREE.Scene {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BufferGeometry(), material));
  return scene;
}

describe('MemoryRenderer uniform textures', () => {
  it('counts a texture held in a ShaderMaterial uniform and frees it on dispose', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const scene = sceneWith(new THREE.ShaderMaterial({ uniforms: { uMap: { value: t } } }));
    expect(renderer.info.memory.textures).toBe(0);
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(1);
    t.dispose();
    expect(renderer.info.memory.textures).toBe(0);
  });

  it('counts textures held in an array uniform', () => {
    const renderer = new MemoryRenderer();
    const a = tex();
    const b = tex();
    const scene = sceneWith(new THREE.ShaderMaterial({ uniforms: { uMaps: { value: [a, b] } } }));
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(2);
    a.dispose();
    b.dispose();
    expect(renderer.info.memory.textures).toBe(0);
  });

  it('counts a shared uniform texture once', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const scene = sceneWith(
      new THREE.ShaderMaterial({ uniforms: { a: { value: t }, b: { value: t } } }),
    );
    renderer.render(scene);
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(1);
  });
});
