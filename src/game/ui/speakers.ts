/** Display names for speaker ids (docs/story/CAST.md). The narrator has none. */
const NAMES: Readonly<Record<string, string>> = {
  tachyon: 'Tachyon',
  'girl-tachyon': 'Girl Tachyon',
  harry: 'Harry',
  helen: 'Helen',
  'harry-and-helen': 'Harry and Helen',
  garry: 'Garry',
  ingrid: 'Ingrid',
  tera: 'Tera',
  molly: 'Molly',
};

/** Every speaker id with a display name (the narrator is not listed). */
export const KNOWN_SPEAKER_IDS: readonly string[] = Object.keys(NAMES);

/** Name to show for a speaker id; null for the narrator (no label). Unknown ids are title-cased. */
export function speakerName(id: string): string | null {
  if (id === 'narrator') return null;
  const known = NAMES[id];
  if (known !== undefined) return known;
  const words = id.split(/[-_\s]+/).filter((w) => w.length > 0);
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
