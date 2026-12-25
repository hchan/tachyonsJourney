import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Body of the first rule whose selector list contains `selector` (whitespace-normalised). */
function rule(selector: string): string {
  const re = /([^{}]+)\{([^{}]*)\}/g;
  for (const m of html.matchAll(re)) {
    const sels = (m[1] ?? '').split(',').map((x) => x.trim().replace(/\s+/g, ' '));
    if (sels.includes(selector)) return (m[2] ?? '').replace(/\s+/g, ' ');
  }
  return '';
}

describe('index.html global CSS', () => {
  it('the hidden attribute beats any inline display, on every element', () => {
    // Without !important an inline display:flex (the miss panel) keeps a hidden box on screen.
    expect(rule('[hidden]')).toContain('display: none !important');
  });

  it('the game canvas leaves no room under itself for a focus to scroll into (T-1927)', () => {
    // Inline and on the baseline, it makes the page a few px taller than the window.
    expect(rule('#game canvas')).toContain('vertical-align: top');
  });

  it('privacy link is a 44px hit target', () => {
    const r = rule('#privacy-link');
    expect(r).toContain('display: inline-flex');
    expect(r).toContain('min-width: 44px');
    expect(r).toContain('min-height: 44px');
  });

  it('privacy link font follows the in-game text size', () => {
    expect(rule('#privacy-link')).toContain('calc(0.875rem * var(--ui-scale, 1))');
  });

  it('dialog actions are sticky at the bottom', () => {
    const r = rule('.dialog-actions');
    expect(r).toContain('position: sticky');
    expect(r).toContain('bottom: 0');
  });

  it('dialogs scale with --ui-scale and stay viewport-centred', () => {
    const r = rule('[role="dialog"]');
    expect(r).toContain('var(--ui-scale, 1)');
    expect(r).toContain('position: fixed');
    expect(r).toContain('100vw - 2rem');
    expect(r).toContain('overflow-y: auto');
  });

  it('dialog buttons use the HIT_CSS formula', () => {
    expect(rule('[role="dialog"] button')).toContain(
      'min-height: max(44px, calc(2.75rem * var(--ui-scale, 1)))',
    );
  });

  it('has a .ui-root base rule that ignores pointer events', () => {
    expect(rule('.ui-root')).toContain('pointer-events: none');
  });

  it('small windows put Hint and Keep going in the top-left corner, level with Menu', () => {
    const query = '@media (max-width: 1023px), (max-height: 575px) {';
    const start = html.indexOf(query);
    expect(start).toBeGreaterThan(-1);
    const block = /^\s*([^{}]+)\{([^{}]*)\}\s*\}/.exec(html.slice(start + query.length));
    expect((block?.[1] ?? '').split(',').map((x) => x.trim())).toEqual([
      '[data-hint-button]',
      '[data-keep-going]',
    ]);
    // !important beats the inline position the scene sets.
    const body = block?.[2] ?? '';
    expect(body).toContain('left: max(0.5rem, env(safe-area-inset-left)) !important');
    expect(body).toContain('right: auto !important');
    // The same top as the Menu button.
    const menu = readFileSync(resolve(process.cwd(), 'src/game/ui/PauseMenu.ts'), 'utf8');
    const menuTop = /menuButton\.style\.top = '([^']+)'/.exec(menu)?.[1];
    expect(menuTop).toBeDefined();
    expect(body).toContain(`top: ${menuTop} !important`);
    // Larger windows are not touched: no other rule names these buttons.
    expect(html.match(/\[data-(?:hint-button|keep-going)\]/g)).toHaveLength(2);
  });

  it('small windows hide the Privacy link, box kept, only under a shown modal dialog (T-1920)', () => {
    const query = '@media (max-width: 1023px), (max-height: 575px) {';
    const found = html
      .split(query)
      .slice(1)
      .map((rest) => /^\s*([^{}]+)\{([^{}]*)\}\s*\}/.exec(rest))
      .filter((m) => m?.[1]?.includes('#privacy-link'));
    expect(found).toHaveLength(1);
    const selector = (found[0]?.[1] ?? '').trim().replace(/\s+/g, ' ');
    // Both dialog roles; a non-modal one, or one that is `hidden` or inside something `hidden`, does not count.
    expect(selector).toBe(
      'body:has(:is([role="dialog"], [role="alertdialog"])[aria-modal="true"]:not([hidden], [hidden] *)) #privacy-link',
    );
    // visibility, not display: mini-games measure the link's box.
    expect((found[0]?.[2] ?? '').trim()).toBe('visibility: hidden;');
    // Never hidden any other way: not in large windows and not for good.
    const hiding = [...html.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(
      (m) => m[1]?.includes('#privacy-link') && /display:\s*none|visibility:|opacity:/.test(m[2] ?? ''),
    );
    expect(hiding).toHaveLength(1);
  });

  it('rotate hint sits at the bottom, not the top', () => {
    const m = /#rotate-hint\s*\{([^}]*position: fixed[^}]*)\}/.exec(html);
    expect(m?.[1]).toContain('bottom:');
    expect(m?.[1]).not.toMatch(/\btop:/);
  });

  it('rotate hint is a neutral suggestion, not a request to rotate', () => {
    const m = /<div id="rotate-hint"[^>]*>\s*<span>([^<]*)<\/span>/.exec(html);
    expect(m?.[1]).toBe('Sideways shows a bigger picture.');
    expect(m?.[1]).not.toMatch(/turn|rotate|works best/i);
    expect(html).toContain('id="privacy-link"');
  });

  it('rotate hint button accessible name is its visible text', () => {
    const m = /<div id="rotate-hint"[^>]*>[\s\S]*?<button([^>]*)>([^<]*)<\/button>/.exec(html);
    expect(m).not.toBeNull();
    const label = /aria-label="([^"]*)"/.exec(m?.[1] ?? '')?.[1];
    const visible = (m?.[2] ?? '').trim();
    expect(visible).not.toBe('');
    expect((label ?? visible).toLowerCase()).toContain(visible.toLowerCase());
  });

  it('has a global visible :focus-visible ring on interactive elements', () => {
    for (const sel of ['button:focus-visible', '[tabindex]:focus-visible', '[role="button"]:focus-visible', 'a:focus-visible', 'input:focus-visible', 'summary:focus-visible', '.dialogue-box:focus-visible']) {
      const r = rule(sel);
      expect(r, sel).toContain('outline: 3px solid #ffe14d');
      expect(r, sel).toContain('outline-offset: 2px');
    }
  });

  it('never removes an outline without a replacement', () => {
    expect(html).not.toMatch(/outline:\s*(none|0)\b/);
  });

  it('high-contrast block covers .sound-caption', () => {
    expect(rule('html[data-high-contrast="true"] .sound-caption')).toContain('background: #000000 !important');
  });

  it('viewport meta covers notches but keeps user zoom', () => {
    const meta = /<meta name="viewport" content="([^"]*)"/.exec(html)?.[1] ?? '';
    expect(meta).toContain('viewport-fit=cover');
    expect(meta).not.toContain('user-scalable');
    expect(meta).not.toContain('maximum-scale');
  });

  it('privacy link font scales with the text-size setting (no px)', () => {
    const r = rule('#privacy-link');
    expect(r).toMatch(/font: [^;]*rem/);
    expect(r).not.toMatch(/font:[^;]*\d+px/);
  });

  it('#game keeps pinch-zoom for DOM panels; only the canvas blocks touch gestures', () => {
    const r = rule('#game');
    expect(r).not.toContain('touch-action');
    expect(r).toContain('overscroll-behavior: none');
    expect(rule('#game canvas')).toContain('touch-action: none');
  });

  it('reduced-motion block disables animation, transition and smooth scroll with !important', () => {
    const base = 'html[data-reduced-motion="true"] *';
    for (const sel of [base, `${base}::before`, `${base}::after`]) {
      const r = rule(sel);
      expect(r, sel).toContain('animation: none !important');
      expect(r, sel).toContain('transition: none !important');
      expect(r, sel).toContain('scroll-behavior: auto !important');
    }
  });
});
