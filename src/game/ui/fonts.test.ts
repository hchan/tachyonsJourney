import { afterEach, describe, expect, it, vi } from 'vitest';
import { bodyFontStack, displayFontCss, displayFontStack, plainDisplayFontStack } from './fonts';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('font stacks', () => {
  it('body stack ends in the generic serif fallback', () => {
    const parts = bodyFontStack().split(',').map((p) => p.trim());
    expect(parts[parts.length - 1]).toBe('serif');
  });

  it('display stack is the serif body stack and names no script font (T-2065)', () => {
    expect(displayFontStack()).toBe('Georgia, "Times New Roman", serif');
    expect(displayFontStack()).toBe(bodyFontStack());
  });
});

describe('displayFontCss', () => {
  it('is a CSS var with the serif stack as default, whatever the attribute says', () => {
    vi.stubGlobal('document', { documentElement: { getAttribute: () => 'true' } });
    expect(displayFontCss()).toBe(`var(--tj-display-font, ${bodyFontStack()})`);
    expect(plainDisplayFontStack()).toBe('Verdana, Arial, sans-serif');
  });
});

describe('plain font setting', () => {
  it('display stack switches to a plain sans stack when data-plain-font is true', () => {
    vi.stubGlobal('document', {
      documentElement: { getAttribute: (k: string) => (k === 'data-plain-font' ? 'true' : null) },
    });
    expect(displayFontStack()).toBe('Verdana, Arial, sans-serif');
  });

  it('display stack keeps the serif stack when the attribute is false', () => {
    vi.stubGlobal('document', { documentElement: { getAttribute: () => 'false' } });
    expect(displayFontStack()).toBe(bodyFontStack());
  });
});
