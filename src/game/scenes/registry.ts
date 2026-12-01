import type Phaser from 'phaser';
import { FusionGame } from '../minigames/fusion/FusionGame';
import { EndingScene } from './EndingScene';
import { BigBangScene } from './setpieces/BigBangScene';
import { PlaceholderMiniGame } from '../minigames/PlaceholderMiniGame';
import { BootScene } from './BootScene';
import { PreloadScene } from './PreloadScene';
import { TitleScene } from './TitleScene';
import { StoryScene } from './StoryScene';
import { ResultScene } from './ResultScene';

export const PHASE1_SCENES: readonly Phaser.Types.Scenes.SceneType[] = [
  BootScene,
  PreloadScene,
  FusionGame,
  TitleScene,
  StoryScene,
  BigBangScene,
  PlaceholderMiniGame,
  ResultScene,
  EndingScene,
];
