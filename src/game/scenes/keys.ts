/** Phaser scene keys for Phase 1. One place, so scenes and the Director never use string literals. */
export const SceneKey = {
  Boot: 'boot',
  Preload: 'preload',
  Title: 'title',
  Story: 'story',
  BigBang: 'setpiece-bigbang',
  Wormhole: 'setpiece-wormhole',
  Trailer: 'setpiece-trailer',
  MiniGame: 'minigame-placeholder',
  Fusion: 'minigame-fusion',
  Dodge: 'minigame-dodge',
  ColourPick: 'minigame-colourpick',
  Zone: 'minigame-zone',
  Timing: 'minigame-timing',
  Ratio: 'minigame-ratio',
  Platformer: 'minigame-platformer',
  StringPath: 'minigame-string',
  Spin: 'minigame-spin',
  Kitchen: 'minigame-kitchen',
  Barcode: 'minigame-barcode',
  Fossils: 'minigame-fossils',
  Redshift: 'minigame-redshift',
  Force: 'minigame-force',
  Result: 'result',
  EndingChoice: 'ending-choice',
  Ending: 'ending',
} as const;

export type SceneKey = (typeof SceneKey)[keyof typeof SceneKey];

export const SCENE_KEYS: readonly SceneKey[] = Object.values(SceneKey);
