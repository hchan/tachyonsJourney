import type Phaser from 'phaser';
import { FusionGame } from '../minigames/fusion/FusionGame';
import { DodgeGame } from '../minigames/dodge/DodgeGame';
import { ColourPickGame } from '../minigames/colourpick/ColourPickGame';
import { ZoneBandGame } from '../minigames/zone/ZoneBandGame';
import { TimingRingGame } from '../minigames/timing/TimingRingGame';
import { RatioMixerGame } from '../minigames/ratio/RatioMixerGame';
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
  DodgeGame,
  ColourPickGame,
  ZoneBandGame,
  TimingRingGame,
  RatioMixerGame,
  TitleScene,
  StoryScene,
  BigBangScene,
  PlaceholderMiniGame,
  ResultScene,
  EndingScene,
];
