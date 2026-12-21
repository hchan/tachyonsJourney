import * as THREE from 'three';
import { CHAPTERS } from '../../story/chapters';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PROP_LOOK, PROP_LOOKS, buildPropLook, propLookFor } from './propLooks';

describe('propLooks', () => {
  it('looks up known ids', () => {
    expect(propLookFor('earth')).toBe(PROP_LOOKS.earth);
    expect(propLookFor('cosmic-string').shape).toBe('torus');
    expect(propLookFor('acorn').capColor).toBeDefined();
  });

  it('falls back to the icosahedron for unknown and inherited ids', () => {
    expect(propLookFor('no-such-prop')).toBe(DEFAULT_PROP_LOOK);
    expect(propLookFor('toString')).toBe(DEFAULT_PROP_LOOK);
    expect(DEFAULT_PROP_LOOK.shape).toBe('icosahedron');
  });

  it('builds a different geometry per shape', () => {
    const geo = (id: string) => (buildPropLook(THREE, id, 1) as THREE.Mesh).geometry.type;
    expect(geo('earth')).toBe('SphereGeometry');
    expect(geo('cosmic-string')).toBe('TorusGeometry');
    expect(geo('nope')).toBe('IcosahedronGeometry');
  });

  it('gives the acorn a cap and builds fresh resources every call', () => {
    const a = buildPropLook(THREE, 'acorn', 1);
    const b = buildPropLook(THREE, 'acorn', 1);
    expect(a.children).toHaveLength(2);
    expect((a.children[0] as THREE.Mesh).geometry).not.toBe((b.children[0] as THREE.Mesh).geometry);
  });

  it('has a look for every prop id the chapters use', () => {
    const missing = CHAPTERS.flatMap((c) => (c.art?.props ?? []).map((p) => p.id)).filter(
      (id) => !Object.hasOwn(PROP_LOOKS, id),
    );
    expect(missing).toEqual([]);
  });
});
