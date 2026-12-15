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

describe('MemoryRenderer dispose bookkeeping', () => {
  it('returns to 0 after render, dispose, render, dispose', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const geometry = new THREE.BufferGeometry();
    const material = new THREE.MeshBasicMaterial({ map: t });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geometry, material));
    for (let i = 0; i < 2; i++) {
      renderer.render(scene);
      expect(renderer.info.memory).toEqual({ geometries: 1, textures: 1 });
      expect(renderer.materials).toBe(1);
      geometry.dispose();
      t.dispose();
      material.dispose();
      expect(renderer.info.memory).toEqual({ geometries: 0, textures: 0 });
      expect(renderer.materials).toBe(0);
    }
  });

  it('counts every material in a material array', () => {
    const renderer = new MemoryRenderer();
    const a = new THREE.MeshBasicMaterial();
    const b = new THREE.MeshBasicMaterial();
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BufferGeometry(), [a, b]));
    renderer.render(scene);
    expect(renderer.materials).toBe(2);
    a.dispose();
    b.dispose();
    expect(renderer.materials).toBe(0);
  });

  it('frees a shared texture once', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: t })));
    scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: t })));
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(1);
    t.dispose();
    expect(renderer.info.memory.textures).toBe(0);
  });

  it('counts a Sprite material and its map', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const material = new THREE.SpriteMaterial({ map: t });
    const scene = new THREE.Scene();
    scene.add(new THREE.Sprite(material));
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(1);
    expect(renderer.materials).toBe(1);
    t.dispose();
    material.dispose();
    expect(renderer.info.memory.textures).toBe(0);
    expect(renderer.materials).toBe(0);
  });

  it('counts a material and map on an object with no geometry', () => {
    const renderer = new MemoryRenderer();
    const t = tex();
    const obj = new THREE.Object3D() as THREE.Object3D & { material?: THREE.Material };
    obj.material = new THREE.MeshBasicMaterial({ map: t });
    const scene = new THREE.Scene();
    scene.add(obj);
    renderer.render(scene);
    expect(renderer.info.memory.textures).toBe(1);
    expect(renderer.materials).toBe(1);
  });
});
