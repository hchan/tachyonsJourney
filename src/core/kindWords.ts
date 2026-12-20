/**
 * One shared pattern for words that shame a child. Copy checks (hints, tips)
 * import it so every list stays the same. Pure TypeScript: no DOM, phaser or three.
 */
export const SHAMING_WORDS =
  /\b(fail(s|ed|ing|ure)?|lose|loses|losing|lost|wrong|bad|game\s+over)\b/i;

/** Harsh words kept out of story text for ages 9-13 (AUDIENCE.md decision A4). */
export const HARSH_WORDS = /\b(sacrific(e[ds]?|ing)|kill(s|ed|ing)?|destroy(s|ed|ing)?|ripped\s+apart)\b/i;
