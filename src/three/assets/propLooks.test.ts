import * as THREE from 'three';
import { CHAPTERS } from '../../story/chapters';
import { describe, expect, it } from 'vitest';
import { collectGltfResources } from './GltfAssets';
import { DEFAULT_PROP_LOOK, PROP_LOOKS, buildPropLook, propLookFor } from './propLooks';

const IDS = [...Object.keys(PROP_LOOKS), 'no-such-prop'];
/** Flat things rock gently instead of turning edge-on. */
const SWAYING = [
  'acorn',
  'burrow',
  'cosmic-string',
  'ring',
  'blackboard',
  'distant-star',
  'black-hole',
];

function meshesOf(obj: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  obj.traverse((n) => {
    if ((n as THREE.Mesh).isMesh) meshes.push(n as THREE.Mesh);
  });
  return meshes;
}

/** The prop inside a turning slot, as ChapterStage places it. */
function placed(id: string, angle: number, size = 1) {
  const slot = new THREE.Group();
  const prop = buildPropLook(THREE, id, size);
  slot.add(prop);
  slot.rotation.y = angle;
  slot.updateMatrixWorld(true);
  return { slot, prop };
}

const axis = (obj: THREE.Object3D, x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).transformDirection(obj.matrixWorld);

describe('propLooks', () => {
  it('looks up known ids', () => {
    expect(propLookFor('earth')).toBe(PROP_LOOKS.earth);
    expect(propLookFor('cosmic-string').model).toBe('string');
    expect(propLookFor('acorn-tree').model).toBe('tree');
    expect(propLookFor('burrow').model).toBe('burrow');
  });

  it('falls back to a ball for unknown and inherited ids', () => {
    expect(propLookFor('no-such-prop')).toBe(DEFAULT_PROP_LOOK);
    expect(propLookFor('toString')).toBe(DEFAULT_PROP_LOOK);
    expect(DEFAULT_PROP_LOOK.model).toBe('ball');
  });

  it('has a look for every prop id the chapters use', () => {
    const missing = CHAPTERS.flatMap((c) => (c.art?.props ?? []).map((p) => p.id)).filter(
      (id) => !Object.hasOwn(PROP_LOOKS, id),
    );
    expect(missing).toEqual([]);
  });

  it('gives every id its own model and a second colour', () => {
    const looks = Object.values(PROP_LOOKS);
    expect(new Set(looks.map((l) => l.model)).size).toBe(looks.length);
    for (const [id, look] of Object.entries(PROP_LOOKS))
      expect(look.accent, id).not.toBe(look.color);
  });

  it('uses no large saturated red', () => {
    const hsl = { h: 0, s: 0, l: 0 };
    for (const [id, look] of Object.entries(PROP_LOOKS)) {
      for (const hex of [look.color, look.accent]) {
        new THREE.Color(hex).getHSL(hsl, THREE.SRGBColorSpace);
        const red = (hsl.h * 360 >= 345 || hsl.h * 360 <= 12) && hsl.s > 0.7;
        expect(red, id).toBe(false);
      }
    }
  });

  it.each(IDS)('%s: toon shaded, smooth, vertex coloured and without textures', (id) => {
    for (const mesh of meshesOf(buildPropLook(THREE, id, 1))) {
      const mat = mesh.material as THREE.ShaderMaterial;
      expect(mat.isShaderMaterial).toBe(true);
      expect((mat as THREE.ShaderMaterial & { flatShading?: boolean }).flatShading).not.toBe(true);
      expect(mat.vertexColors).toBe(true);
      expect(mesh.geometry.getAttribute('color')).toBeDefined();
      const values = [...Object.values(mat), ...Object.values(mat.uniforms).map((u) => u.value)];
      expect(values.some((v) => (v as THREE.Texture | null)?.isTexture)).toBe(false);
    }
  });

  it.each(['earth', 'goldilocks-planet', 'white-dwarf', 'rock', 'asteroid', 'black-hole'])(
    '%s: round body with many segments and smooth normals',
    (id) => {
      const geo = (meshesOf(buildPropLook(THREE, id, 1))[0] as THREE.Mesh).geometry;
      expect(geo.getAttribute('position').count).toBeGreaterThan(1500);
      const index = geo.getIndex()!;
      const normal = geo.getAttribute('normal');
      const at = (i: number) => new THREE.Vector3().fromBufferAttribute(normal, index.getX(i));
      let faceted = 0;
      for (let f = 0; f < index.count; f += 3) {
        if (at(f).distanceTo(at(f + 1)) < 1e-6 && at(f).distanceTo(at(f + 2)) < 1e-6) faceted++;
      }
      expect(faceted / (index.count / 3)).toBeLessThan(0.05);
    },
  );

  it.each(IDS)('%s: builds fresh resources every call', (id) => {
    const resources = () => [...collectGltfResources({ scene: buildPropLook(THREE, id, 1) })];
    const first = new Set(resources());
    expect(resources().some((r) => first.has(r))).toBe(false);
  });

  it.each(IDS)('%s: the ArtSlot collects one geometry and one material per mesh', (id) => {
    const obj = buildPropLook(THREE, id, 1);
    const meshes = meshesOf(obj);
    const found = [...collectGltfResources({ scene: obj })];
    expect(found.filter((r) => r instanceof THREE.BufferGeometry)).toHaveLength(meshes.length);
    expect(found.filter((r) => r instanceof THREE.Material)).toHaveLength(meshes.length);
    expect(found).toHaveLength(meshes.length * 2);
  });

  it.each(IDS)('%s: every geometry made while building is kept or disposed', (id) => {
    const proto = THREE.BufferGeometry.prototype;
    const { setAttribute, dispose } = proto;
    const made = new Set<THREE.BufferGeometry>();
    const freed = new Set<THREE.BufferGeometry>();
    proto.setAttribute = function (this: THREE.BufferGeometry, ...args) {
      made.add(this);
      return setAttribute.apply(this, args);
    };
    proto.dispose = function (this: THREE.BufferGeometry) {
      freed.add(this);
      return dispose.call(this);
    };
    try {
      const kept = new Set(meshesOf(buildPropLook(THREE, id, 1)).map((m) => m.geometry));
      expect([...made].filter((g) => !kept.has(g) && !freed.has(g))).toHaveLength(0);
      expect([...kept].filter((g) => freed.has(g))).toHaveLength(0);
    } finally {
      proto.setAttribute = setAttribute;
      proto.dispose = dispose;
    }
  });

  it.each(IDS)('%s: stays within its space above the cast', (id) => {
    const size = 0.7;
    const { slot } = placed(id, 0, size);
    const bounds = new THREE.Box3().setFromObject(slot, true);
    expect(Math.max(bounds.max.y, -bounds.min.y)).toBeLessThan(1.5 * size);
    expect(Math.max(bounds.max.x, -bounds.min.x)).toBeLessThan(2.6 * size);
  });

  /** Every vertex of the prop's solid (not see-through) meshes, unturned and unleaned. */
  const solidVertices = (id: string, size: number) =>
    meshesOf(buildPropLook(THREE, id, size))
      .filter((m) => !(m.material as THREE.ShaderMaterial).transparent)
      .flatMap((m) => {
        const at = m.geometry.getAttribute('position');
        const color = m.geometry.getAttribute('color');
        return Array.from({ length: at.count }, (_, i) => ({
          x: at.getX(i),
          y: at.getY(i),
          color: [color.getX(i), color.getY(i), color.getZ(i)].join(),
        }));
      });
  const span = (values: readonly number[]) => Math.max(...values) - Math.min(...values);

  it('acorn-tree: stands on a mound that is much wider than its trunk', () => {
    const all = solidVertices('acorn-tree', 1);
    const floor = Math.min(...all.map((v) => v.y));
    const foot = all.filter((v) => v.y < floor + 0.2);
    expect(span(foot.map((v) => v.x))).toBeGreaterThan(1.4);
  });

  it('acorn: small enough to carry, under half as tall as the cast', () => {
    // A cast orb in a row of two is 1.56 units across; chapter props are built at size 0.7.
    expect(span(solidVertices('acorn', 0.7).map((v) => v.y))).toBeLessThan(1.56 / 2);
  });

  it('cosmic-string: plain lines of one colour, with no stripes', () => {
    expect(new Set(solidVertices('cosmic-string', 1).map((v) => v.color)).size).toBe(1);
  });

  it('cosmic-string: branches reach well above and below the main line', () => {
    expect(span(solidVertices('cosmic-string', 1).map((v) => v.y))).toBeGreaterThan(2);
  });

  it('cosmic-string: cheap to draw, at most 45,000 vertices', () => {
    const counts = meshesOf(buildPropLook(THREE, 'cosmic-string', 1)).map(
      (m) => m.geometry.getAttribute('position').count,
    );
    expect(counts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(45_000);
  });

  it.each(SWAYING)('%s: keeps its face to the viewer while the slot turns', (id) => {
    for (let angle = 0; angle < Math.PI * 4; angle += 0.4) {
      const { prop } = placed(id, angle);
      expect(axis(prop, 0, 0, 1).z).toBeGreaterThan(0.85);
    }
  });

  it('turns round things with the slot and leans them towards the viewer', () => {
    expect(axis(placed('earth', Math.PI).prop, 0, 0, 1).z).toBeLessThan(-0.8);
    for (const id of IDS) expect(axis(placed(id, 0).prop, 0, 1, 0).z).toBeGreaterThan(0.05);
  });

  it('follows later turns of the same slot (loop time, not frames)', () => {
    const { slot, prop } = placed('earth', 0);
    const at = () => axis(prop, 1, 0, 0).x;
    slot.rotation.y = Math.PI / 2;
    slot.updateMatrixWorld();
    slot.updateMatrixWorld();
    expect(at()).toBeCloseTo(0);
  });
});

describe('the young earth (T-2127)', () => {
  /** Every vertex of the planet: its colour (linear) and the direction it faces. */
  function surface() {
    const geo = meshesOf(buildPropLook(THREE, 'earth', 1))[0]!.geometry;
    const pos = geo.getAttribute('position');
    const col = geo.getAttribute('color');
    return Array.from({ length: pos.count }, (_, i) => ({
      r: col.getX(i),
      g: col.getY(i),
      b: col.getZ(i),
      at: new THREE.Vector3().fromBufferAttribute(pos, i).normalize(),
    }));
  }
  /** The vertex nearest a latitude and longitude in degrees; longitude 0 faces the camera. */
  function colourAt(all: ReturnType<typeof surface>, lat: number, lon: number) {
    const [a, b] = [THREE.MathUtils.degToRad(lat), THREE.MathUtils.degToRad(lon)];
    const to = new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b));
    return all.reduce((best, v) => (v.at.dot(to) > best.at.dot(to) ? v : best));
  }

  it('has no green anywhere: no plants yet', () => {
    const green = surface().filter((v) => v.g > v.r + 0.005 && v.g > v.b + 0.005);
    expect(green.length).toBe(0);
  });

  it('has no white polar caps', () => {
    const white = surface().filter((v) => Math.min(v.r, v.g, v.b) > 0.86);
    expect(white.length).toBe(0);
  });

  it('has brown-grey land with soft light and dark, and no tan deserts', () => {
    const land = surface().filter((v) => v.r > v.b * 1.1);
    expect(land.length).toBeGreaterThan(1000);
    // Sand has far less blue for its red than grey-brown rock does.
    expect(land.filter((v) => v.b < v.r * 0.45).length).toBe(0);
    const reds = land.filter((v) => v.g < v.r * 0.85).map((v) => v.r);
    const [lo, hi] = [Math.min(...reds), Math.max(...reds)];
    expect(hi / lo).toBeGreaterThan(1.2);
    expect(hi / lo).toBeLessThan(2.5);
  });

  it('keeps the land where it was, with sea between', () => {
    const all = surface();
    for (const [lat, lon] of [[6, 18], [22, 12], [56, 78], [-10, -55], [-25, 134], [45, -100]]) {
      const v = colourAt(all, lat!, lon!);
      expect(v.r, `${lat},${lon}`).toBeGreaterThan(v.b);
    }
    for (const [lat, lon] of [[0, -140], [-30, -15], [-35, 85], [30, -45]]) {
      const v = colourAt(all, lat!, lon!);
      expect(v.b, `${lat},${lon}`).toBeGreaterThan(v.r);
    }
  });
});
