import { SceneKey } from './keys';

/** Which scene plays each chapter's mini-game. Chapters not listed use the placeholder. */
export const MINIGAME_SCENES: Readonly<Record<string, SceneKey>> = {
  'ch01.game': SceneKey.Dodge,
  'ch02.game': SceneKey.Fusion,
  'ch04.game': SceneKey.ColourPick,
  'ch05.game': SceneKey.Zone,
  'ch06.game': SceneKey.Timing,
  'ch07.game': SceneKey.Zone,
  'ch09.game': SceneKey.Ratio,
  'ch11.game': SceneKey.Dodge,
};
