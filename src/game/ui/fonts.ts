import { FONTS, type FontKey } from '../assets';

/** CSS family name and generic fallback for each manifest font. */
export const FONT_FAMILIES: Record<FontKey, { family: string; fallback: string }> = {
  // Stoney Billy has an UNKNOWN licence (see public/assets/LICENSES.md). Do not ship publicly.
  stoneyBilly: { family: 'Stoney Billy', fallback: 'cursive' },
  tangerineRegular: { family: 'Tangerine', fallback: 'cursive' },
  tangerineBold: { family: 'Tangerine', fallback: 'cursive' },
};

/** Safe readable stack for body text; never depends on a loaded font. */
export const READABLE_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** CSS font-family value with quoted family and generic fallback. */
export function fontStack(key: FontKey): string {
  const f = FONT_FAMILIES[key];
  return `"${f.family}", ${f.fallback}, ${READABLE_STACK}`;
}

function joinBase(base: string, path: string): string {
  return `${base.endsWith('/') ? base : `${base}/`}${path}`;
}

/** The @font-face rules for the manifest fonts. `font-display: swap` keeps text visible. */
export function fontFaceCss(base = './'): string {
  return (Object.keys(FONTS) as FontKey[])
    .map((key) => {
      const weight = key === 'tangerineBold' ? 'bold' : 'normal';
      return `@font-face{font-family:"${FONT_FAMILIES[key].family}";src:url("${joinBase(base, FONTS[key])}");font-weight:${weight};font-display:swap;}`;
    })
    .join('\n');
}

/**
 * Injects the @font-face rules and waits (up to timeoutMs) for the fonts.
 * Never rejects: on failure the fallback stacks are used. Returns a remove function.
 */
export async function loadFonts(
  doc: Document = document,
  base = './',
  timeoutMs = 2000,
): Promise<() => void> {
  const style = doc.createElement('style');
  style.textContent = fontFaceCss(base);
  doc.head.appendChild(style);
  const remove = () => style.remove();
  const fonts = doc.fonts;
  if (fonts === undefined) return remove;
  const loads = (Object.keys(FONTS) as FontKey[]).map((key) =>
    fonts
      .load(`${key === 'tangerineBold' ? 'bold ' : ''}16px "${FONT_FAMILIES[key].family}"`)
      .catch(() => []),
  );
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });
  await Promise.race([Promise.all(loads).then(() => undefined), timeout]);
  if (timer !== undefined) clearTimeout(timer);
  return remove;
}
