import Phaser from 'phaser';
import type { StepSceneData } from '../Director';
import { uiRootFor } from '../ui/uiRoot';
import { uiFont } from '../../core/uiScale';
import { DialogueBox } from '../ui/DialogueBox';
import { SceneKey } from './keys';
import { linesForStep, starField } from './storyBeat';

/** Optional registry booleans / numbers; reduced motion falls back to the OS setting. */
export const STORY_REDUCED_MOTION_KEY = 'reducedMotion';
export const STORY_TEXT_SCALE_KEY = 'textScale';
const STAR_COUNT = 80;

/** Plays one story step through the DOM DialogueBox over a starfield, then calls data.onDone() once. */
export class StoryScene extends Phaser.Scene {
  private box?: DialogueBox;
  private done = false;
  private stars: Phaser.GameObjects.Arc[] = [];

  constructor() {
    super(SceneKey.Story);
  }

  create(data: StepSceneData): void {
    // Scene instances are reused on restart: reset all state.
    this.done = false;
    this.stars = [];
    const reduced = this.readReducedMotion();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registry.events;
    reg.off(`changedata-${STORY_REDUCED_MOTION_KEY}`, this.onReducedMotionChanged, this);
    reg.on(`changedata-${STORY_REDUCED_MOTION_KEY}`, this.onReducedMotionChanged, this);
    reg.off(`changedata-${STORY_TEXT_SCALE_KEY}`, this.onTextScaleChanged, this);
    reg.on(`changedata-${STORY_TEXT_SCALE_KEY}`, this.onTextScaleChanged, this);
    this.cameras.main.setBackgroundColor(0x05060f);
    this.drawStars(reduced);

    const lines = linesForStep(data.chapter, data.step);
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    const scale = this.registry.get(STORY_TEXT_SCALE_KEY) as number | undefined;
    this.box = new DialogueBox(parent, {
      reducedMotion: reduced,
      textScale: typeof scale === 'number' ? scale : 1,
      onDone: () => this.finish(data),
    });
    this.box.show(lines);
  }

  private drawStars(reduced: boolean): void {
    const { width, height } = this.scale;
    for (const s of starField(STAR_COUNT)) {
      const star = this.add.circle(s.x * width, s.y * height, s.r, 0xffffff, 0.8);
      this.stars.push(star);
      if (!reduced) {
        this.tweens.add({ targets: star, alpha: 0.25, duration: 1500 + s.phase * 1500, yoyo: true, repeat: -1, delay: s.phase * 1500 });
      }
    }
  }

  private finish(data: StepSceneData): void {
    if (this.done) return;
    this.done = true;
    data.onDone();
  }

  private readReducedMotion(): boolean {
    const fromRegistry = this.registry.get(STORY_REDUCED_MOTION_KEY) as boolean | undefined;
    if (typeof fromRegistry === 'boolean') return fromRegistry;
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value === 'boolean') this.box?.setReducedMotion(value);
  }

  /** Same size rule as the DialogueBox constructor: base 1.25rem times the scale. */
  private onTextScaleChanged(_parent: unknown, value: unknown): void {
    if (typeof value === 'number' && this.box) this.box.element.style.fontSize = uiFont(value * 1.25);
  }

  private teardown(): void {
    this.registry.events.off(`changedata-${STORY_TEXT_SCALE_KEY}`, this.onTextScaleChanged, this);
    this.registry.events.off(`changedata-${STORY_REDUCED_MOTION_KEY}`, this.onReducedMotionChanged, this);
    this.box?.destroy();
    this.box = undefined;
    this.tweens.killAll();
    for (const s of this.stars) s.destroy();
    this.stars = [];
  }
}
