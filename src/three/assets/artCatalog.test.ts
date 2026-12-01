import { describe, expect, it } from 'vitest';
import { ART_CATALOG, type ArtCatalogEntry } from './artCatalog';
import { MODELS } from './modelManifest';

/** Art ids whose catalogue entry names a model id that is not in MODELS. */
function missingModels(
  catalog: Readonly<Record<string, ArtCatalogEntry>>,
  modelIds: ReadonlySet<string>,
): string[] {
  return Object.entries(catalog)
    .filter(([, entry]) => !modelIds.has(entry.modelId))
    .map(([artId]) => artId);
}

describe('ART_CATALOG', () => {
  const modelIds = new Set(MODELS.map((m) => m.id));

  it('points every entry at a model that exists in MODELS', () => {
    expect(missingModels(ART_CATALOG, modelIds)).toEqual([]);
  });

  it('flags a fake entry whose model is missing', () => {
    const bad = { ...ART_CATALOG, 'fake-art': { modelId: 'no-such-model' } };
    expect(missingModels(bad, modelIds)).toEqual(['fake-art']);
  });
});
