import type Phaser from 'phaser';
import { EndingScene } from './EndingScene';
import { EndingChoiceScene } from './EndingChoiceScene';
import { BigBangScene } from './setpieces/BigBangScene';
import { PlaceholderMiniGame } from '../minigames/PlaceholderMiniGame';
import { BootScene } from './BootScene';
import { PreloadScene } from './PreloadScene';
import { TitleScene } from './TitleScene';
import { StoryScene } from './StoryScene';
import { ResultScene } from './ResultScene';

/** Always-loaded scenes. Mini-games and some set pieces load on demand (`lazyScenes.ts`). */
export const PHASE1_SCENES: readonly Phaser.Types.Scenes.SceneType[] = [
  BootScene,
  PreloadScene,
  TitleScene,
  StoryScene,
  BigBangScene,
  PlaceholderMiniGame,
  ResultScene,
  EndingChoiceScene,
  EndingScene,
];
