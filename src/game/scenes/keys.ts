/** Phaser scene keys for Phase 1. One place, so scenes and the Director never use string literals. */
export const SceneKey = {
  Boot: 'boot',
  Preload: 'preload',
  Title: 'title',
  Story: 'story',
  BigBang: 'setpiece-bigbang',
  MiniGame: 'minigame-placeholder',
  Fusion: 'minigame-fusion',
  Result: 'result',
  Ending: 'ending',
} as const;

export type SceneKey = (typeof SceneKey)[keyof typeof SceneKey];

export const SCENE_KEYS: readonly SceneKey[] = Object.values(SceneKey);
