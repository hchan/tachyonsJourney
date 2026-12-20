import { FONTS, type FontKey } from '../assets';

/** CSS family names and fallbacks for each manifest font. */
export const FONT_FAMILIES: Record<FontKey, string> = {
  tangerineRegular: 'Tangerine',
  tangerineBold: 'Tangerine',
};

const BODY_FALLBACK = 'Georgia, "Times New Roman", serif';

/** Readable body stack. Tangerine is decorative, so body text falls back to a plain serif. */
export function bodyFontStack(): string {
  return BODY_FALLBACK;
}

const PLAIN_DISPLAY = 'Verdana, Arial, sans-serif';

/** The plain sans stack used when the Plain font setting is on. */
export function plainDisplayFontStack(): string {
  return PLAIN_DISPLAY;
}

/**
 * Display stack for DOM text: a CSS variable, so it switches live when applySettings sets
 * --tj-display-font on the root. The default is the Tangerine stack. Canvas text must use
 * displayFontStack(), which cannot resolve var().
 */
export function displayFontCss(): string {
  return `var(--tj-display-font, "${FONT_FAMILIES.tangerineBold}", ${BODY_FALLBACK})`;
}

/**
 * Display stack for titles and speaker names, with fallbacks if a font fails to load.
 * The opt-in Plain font setting (html[data-plain-font="true"]) swaps in a plain sans stack.
 * Read at call time, not a CSS variable: Phaser canvas text cannot resolve var().
 */
export function displayFontStack(): string {
  if (
    typeof document !== 'undefined' &&
    document.documentElement?.getAttribute('data-plain-font') === 'true'
  ) {
    return PLAIN_DISPLAY;
  }
  return `"${FONT_FAMILIES.tangerineBold}", ${BODY_FALLBACK}`;
}

/** Resolve an asset path against the site base (Vite sets BASE_URL). */
export function fontUrl(key: FontKey, base = '/'): string {
  return `${base.endsWith('/') ? base : `${base}/`}${FONTS[key]}`;
}

/**
 * Load every manifest font via FontFace and add it to the document. A font that fails to
 * load is skipped: the fallback stacks keep text readable. Never rejects.
 */
export async function loadFonts(base: string = import.meta.env.BASE_URL): Promise<FontKey[]> {
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return [];
  const loaded: FontKey[] = [];
  await Promise.all(
    (Object.keys(FONTS) as FontKey[]).map(async (key) => {
      try {
        const weight = key === 'tangerineBold' ? '700' : '400';
        const face = new FontFace(FONT_FAMILIES[key], `url("${fontUrl(key, base)}")`, { weight });
        await face.load();
        document.fonts.add(face);
        loaded.push(key);
      } catch {
        // Fallback font stack is used instead.
      }
    }),
  );
  return loaded;
}
