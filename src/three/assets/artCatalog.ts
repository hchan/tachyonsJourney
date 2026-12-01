/**
 * Maps an art id (the ids a chapter's `art` manifest uses) to a model id in the generated
 * model manifest (modelManifest.ts). Empty until the owner approves AI art: the game ships
 * with zero AI assets and every ArtSlot shows its procedural placeholder.
 */
export interface ArtCatalogEntry {
  /** Id in MODELS (modelManifest.ts). */
  readonly modelId: string;
}

export const ART_CATALOG: Readonly<Record<string, ArtCatalogEntry>> = {};
