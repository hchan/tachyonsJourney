import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  BUFFER_BUDGET,
  BUFFER_TOLERANCE_PX,
  SIZES,
  THREE_MAX_PIXEL_RATIO,
  bufferRange,
  checkBuffer,
  checkMeasure,
  boxesOverlap,
  checkViewport,
  isPortrait,
  type Measure,
} from './resolutions.ts';

const box = { left: 0, top: 0, width: 1280, height: 720 };
const base = (): Measure => ({
  phaser: { css: box, buffer: { width: 1280, height: 720 } },
  three: box,
  threeBuffer: { width: 1280, height: 720 },
  viewport: { width: 1280, height: 720 },
  overlays: [{ label: 'ok', box: { left: 10, top: 10, width: 100, height: 100 } }],
  buttons: [{ label: 'b', box: { left: 10, top: 10, width: 50, height: 50 } }],
});
const all = (m: Measure): string[] => {
  const f = checkMeasure(m);
  return [...f.hard, ...f.soft];
};

describe('matrix checks', () => {
  it('includes 5120x2880', () => {
    assert.ok(SIZES.some((s) => s.width === 5120 && s.height === 2880));
  });
  it('passes a clean measure', () => {
    assert.deepEqual(all(base()), []);
  });
  it('fails when the three buffer differs from the Phaser buffer', () => {
    const m = base();
    m.threeBuffer = { width: 2400, height: 1350 };
    assert.match(all(m).join('\n'), /three buffer/);
  });
  it('fails when an overlay or button leaves the viewport', () => {
    const m = base();
    m.overlays = [{ label: 'dlg', box: { left: 0, top: 700, width: 100, height: 100 } }];
    m.buttons = [{ label: 'Done', box: { left: 1250, top: 10, width: 50, height: 50 } }];
    const out = all(m).join('\n');
    assert.match(out, /overlay "dlg" leaves the viewport/);
    assert.match(out, /button "Done" leaves the viewport/);
  });
});

describe('modal overlays', () => {
  const phone = (modal: boolean | undefined, height: number): Measure => ({
    phaser: { css: { left: 0, top: 312, width: 390, height: 219 }, buffer: { width: 1170, height: 658 } },
    three: null,
    viewport: { width: 390, height: 844 },
    overlays: [{ label: 'Paused', box: { left: 20, top: 100, width: 350, height }, modal }],
    buttons: [],
  });
  it('skips the canvas-box test for a modal inside the viewport', () => {
    assert.doesNotMatch(all(phone(true, 600)).join('\n'), /outside the canvas box/);
  });
  it('still reports a non-modal overlay outside the canvas box', () => {
    assert.match(all(phone(undefined, 600)).join('\n'), /outside the canvas box/);
  });
  it('still reports a modal taller than the viewport', () => {
    assert.match(all(phone(true, 900)).join('\n'), /leaves the viewport/);
  });
});

describe('portrait dialogue sheet', () => {
  const sheet = (top: number, viewportH = 844): Measure => ({
    phaser: { css: { left: 0, top: 312, width: 390, height: 219 }, buffer: { width: 1170, height: 658 } },
    three: null,
    viewport: { width: 390, height: viewportH },
    overlays: [{ label: 'dialogue-box', box: { left: 10, top, width: 370, height: 300 }, sheet: true }],
    buttons: [],
  });
  it('accepts a sheet below the picture, outside the canvas box', () => {
    assert.deepEqual(all(sheet(540)), []);
  });
  it('rejects a sheet overlapping the picture', () => {
    assert.match(all(sheet(400)).join('\n'), /overlaps the canvas picture/);
  });
  it('rejects a sheet leaving the window', () => {
    assert.match(all(sheet(540, 700)).join('\n'), /leaves the viewport/);
  });
  it('keeps the canvas-box rule in landscape', () => {
    const m = sheet(540);
    m.viewport = { width: 1280, height: 720 };
    assert.match(all(m).join('\n'), /outside the canvas box/);
  });
  it('has pure helpers', () => {
    assert.ok(isPortrait({ width: 390, height: 844 }));
    assert.ok(!isPortrait(undefined));
    const a = { left: 0, top: 0, width: 10, height: 10 };
    assert.ok(!boxesOverlap(a, { left: 10, top: 0, width: 5, height: 5 }));
    assert.ok(boxesOverlap(a, { left: 5, top: 5, width: 5, height: 5 }));
  });
});

describe('bufferRange', () => {
  it('is about css x dpr, capped at the budget, never below the design width', () => {
    assert.deepEqual(bufferRange(1200, 1), { min: 1199, max: 1501 });
    assert.deepEqual(bufferRange(500, 1), { min: 499, max: 1280 });
    assert.deepEqual(bufferRange(3840, 1), {
      min: BUFFER_BUDGET.width - 1,
      max: BUFFER_BUDGET.width,
    });
  });
});

describe('checkBuffer', () => {
  const at = (w: number, h: number, cssW = 1280): Measure => {
    const m = base();
    m.phaser = { css: { ...box, width: cssW }, buffer: { width: w, height: h } };
    return m;
  };
  it('accepts the exact buffer', () => {
    assert.deepEqual(checkBuffer(at(1280, 720), 1), []);
  });
  it('accepts the 2560x1440 budget and rejects anything over it', () => {
    assert.deepEqual(checkBuffer(at(2560, 1440, 2560), 1), []);
    const over = checkBuffer(at(2562, 1441, 2560), 1);
    assert.ok(over.some((x) => x.includes('exceeds the 2560x1440 budget')));
  });
  it('flags a non 16:9 buffer', () => {
    assert.ok(checkBuffer(at(1280, 800), 1).some((x) => x.includes('not 16:9')));
  });
  it('flags a width outside the range', () => {
    assert.ok(checkBuffer(at(640, 360), 1).some((x) => x.includes('outside')));
  });
});

describe('buffer tolerance in checkMeasure', () => {
  it('allows 2 px difference at each edge and fails 3', () => {
    assert.equal(BUFFER_TOLERANCE_PX, 2);
    const m = base();
    m.threeBuffer = { width: 1282, height: 720 };
    assert.deepEqual(all(m), []);
    m.threeBuffer = { width: 1278, height: 720 };
    assert.deepEqual(all(m), []);
    m.threeBuffer = { width: 1280, height: 722 };
    assert.deepEqual(all(m), []);
    m.threeBuffer = { width: 1280, height: 718 };
    assert.deepEqual(all(m), []);
    m.threeBuffer = { width: 1283, height: 720 };
    assert.equal(all(m).length, 1);
    m.threeBuffer = { width: 1280, height: 717 };
    assert.equal(all(m).length, 1);
  });
});

describe('three buffer under the pixel-ratio cap', () => {
  const at = (phaserW: number, cssW: number, threeW: number): Measure => {
    const m = base();
    m.phaser = {
      css: { ...box, width: cssW },
      buffer: { width: phaserW, height: Math.round((phaserW * 9) / 16) },
    };
    m.three = m.phaser.css;
    m.viewport = { width: 2000, height: 1000 };
    m.threeBuffer = { width: threeW, height: Math.round((threeW * 9) / 16) };
    return m;
  };
  it('passes a smaller three buffer when Phaser is past the cap', () => {
    assert.deepEqual(all(at(1280, 390, 780)), []);
  });
  it('fails a smaller three buffer when the ratio is under the cap', () => {
    assert.match(all(at(1280, 1280, 780)).join('\n'), /three buffer/);
  });
  it('fails a larger three buffer even past the cap', () => {
    assert.match(all(at(1280, 390, 1500)).join('\n'), /three buffer/);
  });
});

describe('checkViewport', () => {
  it('is empty without a viewport or when everything fits', () => {
    const m = base();
    delete m.viewport;
    assert.deepEqual(checkViewport(m), []);
    assert.deepEqual(checkViewport(base()), []);
  });
  it('flags an overlay and a button that overflow the viewport', () => {
    const m = base();
    m.overlays = [{ label: 'wide', box: { left: 0, top: 0, width: 1300, height: 100 } }];
    m.buttons = [{ label: 'low', box: { left: 0, top: 700, width: 50, height: 50 } }];
    const out = checkViewport(m);
    assert.equal(out.length, 2);
    assert.ok(out[0]?.includes('overlay "wide" leaves the viewport 1280x720'));
    assert.ok(out[1]?.includes('button "low" leaves the viewport 1280x720'));
  });
  it('allows 1 px of slack', () => {
    const m = base();
    m.overlays = [{ label: 'edge', box: { left: -1, top: 0, width: 1281, height: 720 } }];
    assert.deepEqual(checkViewport(m), []);
  });
});

describe('THREE_MAX_PIXEL_RATIO', () => {
  it('matches DEFAULT_MAX_PIXEL_RATIO in ThreeHost.ts', () => {
    const src = readFileSync(new URL('../../src/three/ThreeHost.ts', import.meta.url), 'utf8');
    const match = /export const DEFAULT_MAX_PIXEL_RATIO\s*=\s*([\d.]+)\s*;/.exec(src);
    assert.ok(match, 'DEFAULT_MAX_PIXEL_RATIO not found in ThreeHost.ts');
    assert.equal(THREE_MAX_PIXEL_RATIO, Number(match[1]));
  });
});
