/** No font files ship: every stack names fonts the system already has. */
const BODY_FALLBACK = 'Georgia, "Times New Roman", serif';

/** Readable body stack: a plain serif. */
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
 * --tj-display-font on the root. The default is the serif stack. Canvas text must use
 * displayFontStack(), which cannot resolve var().
 */
export function displayFontCss(): string {
  return `var(--tj-display-font, ${BODY_FALLBACK})`;
}

/**
 * Display stack for titles and speaker names: the serif stack.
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
  return BODY_FALLBACK;
}
