import { afterEach, describe, expect, it, vi } from 'vitest';
import { bodyFontStack, displayFontCss, displayFontStack, plainDisplayFontStack, fontUrl, loadFonts } from './fonts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('font stacks', () => {
  it('body stack ends in the generic serif fallback', () => {
    const parts = bodyFontStack().split(',').map((p) => p.trim());
    expect(parts[parts.length - 1]).toBe('serif');
  });

  it('display stack starts with Tangerine and keeps the body fallback', () => {
    expect(displayFontStack().startsWith('"Tangerine"')).toBe(true);
    expect(displayFontStack().endsWith(bodyFontStack())).toBe(true);
  });
});

describe('displayFontCss', () => {
  it('is a CSS var with the Tangerine stack as default, whatever the attribute says', () => {
    vi.stubGlobal('document', { documentElement: { getAttribute: () => 'true' } });
    expect(displayFontCss()).toBe(`var(--tj-display-font, "Tangerine", ${bodyFontStack()})`);
    expect(plainDisplayFontStack()).toBe('Verdana, Arial, sans-serif');
  });
});

describe('plain font setting', () => {
  it('display stack switches to a plain sans stack when data-plain-font is true', () => {
    vi.stubGlobal('document', {
      documentElement: { getAttribute: (k: string) => (k === 'data-plain-font' ? 'true' : null) },
    });
    expect(displayFontStack()).toBe('Verdana, Arial, sans-serif');
    expect(displayFontStack()).not.toContain('Tangerine');
  });

  it('display stack keeps Tangerine first when the attribute is false', () => {
    vi.stubGlobal('document', { documentElement: { getAttribute: () => 'false' } });
    expect(displayFontStack().startsWith('"Tangerine"')).toBe(true);
  });
});

describe('fontUrl', () => {
  it('joins a root base', () => {
    expect(fontUrl('tangerineRegular')).toBe('/assets/fonts/Tangerine_Regular.ttf');
  });

  it('handles a non-root base with or without a trailing slash', () => {
    expect(fontUrl('tangerineBold', '/tj/')).toBe('/tj/assets/fonts/Tangerine_Bold.ttf');
    expect(fontUrl('tangerineBold', '/tj')).toBe('/tj/assets/fonts/Tangerine_Bold.ttf');
  });
});

describe('loadFonts', () => {
  it('returns an empty list without FontFace or document', async () => {
    expect(await loadFonts('/')).toEqual([]);
  });

  it('does not throw when every FontFace load rejects', async () => {
    const add = vi.fn();
    vi.stubGlobal('document', { fonts: { add } });
    vi.stubGlobal(
      'FontFace',
      class {
        load() {
          return Promise.reject(new Error('network'));
        }
      },
    );
    await expect(loadFonts('/tj/')).resolves.toEqual([]);
    expect(add).not.toHaveBeenCalled();
  });

  it('reports fonts that load and skips ones that fail', async () => {
    const add = vi.fn();
    vi.stubGlobal('document', { fonts: { add } });
    vi.stubGlobal(
      'FontFace',
      class {
        constructor(
          _f: string,
          readonly src: string,
        ) {}
        load() {
          return this.src.includes('Bold') ? Promise.reject(new Error('x')) : Promise.resolve(this);
        }
      },
    );
    expect(await loadFonts('/')).toEqual(['tangerineRegular']);
    expect(add).toHaveBeenCalledTimes(1);
  });
});
