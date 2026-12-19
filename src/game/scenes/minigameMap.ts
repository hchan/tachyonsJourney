import { SceneKey } from './keys';

/** Which scene plays each chapter's mini-game. Chapters not listed use the placeholder. */
export const MINIGAME_SCENES: Readonly<Record<string, SceneKey>> = {
  'ch01.spin': SceneKey.Spin,
  'ch01.game': SceneKey.Dodge,
  'ch02.game': SceneKey.Fusion,
  'ch02.kitchen': SceneKey.Kitchen,
  'ch04.barcode': SceneKey.Barcode,
  'ch08.fossils': SceneKey.Fossils,
  'ch03.game': SceneKey.Platformer,
  'ch04.game': SceneKey.ColourPick,
  'ch05.game': SceneKey.Zone,
  'ch06.game': SceneKey.Timing,
  'ch07.game': SceneKey.Zone,
  'ch08.game': SceneKey.Platformer,
  'ch09.game': SceneKey.Ratio,
  'ch09.force': SceneKey.Force,
  'ch10.game': SceneKey.Redshift,
  'ch10.redshift': SceneKey.Redshift,
  'ch11.game': SceneKey.Dodge,
  'ch12.game': SceneKey.StringPath,
};
