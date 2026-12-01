import Phaser from 'phaser';
import type { StoryBeat } from '../../story/types';
import { DialogueBox } from '../ui/DialogueBox';
import { SceneKey } from './keys';

/** Emitted on the scene's own events when the beat has been read to the end. Wiring is the Director's job. */
export const STORY_DONE = 'story-done';
/** Optional registry booleans / numbers; reduced motion falls back to the OS setting. */
export const STORY_REDUCED_MOTION_KEY = 'reducedMotion';
export const STORY_TEXT_SCALE_KEY = 'textScale';

export interface StorySceneData {
  readonly beat?: StoryBeat;
}

/** Plays one story beat through the DOM DialogueBox, then emits STORY_DONE once. */
export class StoryScene extends Phaser.Scene {
  private box?: DialogueBox;
  private done = false;

  constructor() {
    super(SceneKey.Story);
  }

  create(data: StorySceneData = {}): void {
    // Scene instances are reused on restart: reset all state.
    this.done = false;
    const parent = this.game.canvas.parentElement ?? document.body;
    this.cameras.main.setBackgroundColor(0x000000);
    const scale = this.registry.get(STORY_TEXT_SCALE_KEY) as number | undefined;
    this.box = new DialogueBox(parent, {
      reducedMotion: this.readReducedMotion(),
      textScale: typeof scale === 'number' ? scale : 1,
      onDone: () => this.finish(),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.box.show(data.beat?.lines ?? []);
  }

  private finish(): void {
    if (this.done) return;
    this.done = true;
    this.events.emit(STORY_DONE);
  }

  private readReducedMotion(): boolean {
    const fromRegistry = this.registry.get(STORY_REDUCED_MOTION_KEY) as boolean | undefined;
    if (typeof fromRegistry === 'boolean') return fromRegistry;
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private teardown(): void {
    this.box?.destroy();
    this.box = undefined;
  }
}
