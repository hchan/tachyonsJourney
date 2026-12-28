import Phaser from 'phaser';
import type { StepSceneData } from '../Director';
import { uiRootFor } from '../ui/uiRoot';
import { DialogueBox } from '../ui/DialogueBox';
import { ChapterOpeningCard } from '../ui/ChapterOpeningCard';
import { displayNumber } from '../../story/chapters';
import { SceneKey } from './keys';
import { beatArt } from '../../story/types';
import type { ChapterStage } from '../../three/stages/ChapterStage';
import { linesForStep, starField } from './storyBeat';
import { mountStoryStage, starFallbackFade, watchContextLoss } from './storyStage';
import { peekThreeHost, type GameLike } from '../../three/ThreeHost';
import {
  REDUCED_MOTION_REGISTRY_KEY,
  readReducedMotion as readSharedReducedMotion,
} from '../reducedMotionRead';

/** Optional registry booleans / numbers; reduced motion falls back to the OS setting. */
export const STORY_REDUCED_MOTION_KEY = REDUCED_MOTION_REGISTRY_KEY;
const STAR_COUNT = 80;
const RESIZE_EVENT = 'resize';

/** Plays one story step through the DOM DialogueBox over a starfield, then calls data.onDone() once. */
export class StoryScene extends Phaser.Scene {
  private box?: DialogueBox;
  private card?: ChapterOpeningCard;
  private done = false;
  private stars: Phaser.GameObjects.Arc[] = [];
  private stage?: ChapterStage;
  private generation = 0;
  private alive = false;
  private unwatchContext?: () => void;
  private veil?: Phaser.GameObjects.Rectangle;
  private starPos: { x: number; y: number }[] = [];
  private watchingResize = false;
  /** The current line's speaker, kept so a stage that mounts late still highlights it. */
  private speaker: string | null = null;

  constructor() {
    super(SceneKey.Story);
  }

  create(data: StepSceneData): void {
    // Scene instances are reused on restart: reset all state.
    this.done = false;
    this.stopResize();
    this.stars = [];
    this.starPos = [];
    this.veil?.destroy();
    this.veil = undefined;
    this.unwatchContext?.();
    this.unwatchContext = undefined;
    this.stage = undefined;
    this.speaker = null;
    this.alive = true;
    const gen = ++this.generation;
    const reduced = this.readReducedMotion();
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registry.events;
    reg.off(`changedata-${STORY_REDUCED_MOTION_KEY}`, this.onReducedMotionChanged, this);
    reg.on(`changedata-${STORY_REDUCED_MOTION_KEY}`, this.onReducedMotionChanged, this);
    void this.mountBackdrop(data, gen, reduced);

    const lines = linesForStep(data.chapter, data.step);
    const parent = uiRootFor(this.game).el as unknown as HTMLElement;
    const play = (): void => {
      if (!this.alive || gen !== this.generation) return;
      this.box = new DialogueBox(parent, {
        reducedMotion: this.readReducedMotion(),
        onLine: (line) => this.speak(line.speaker),
        onDone: () => this.finish(data),
      });
      this.box.show(lines);
    };
    // The opening card comes only before the chapter's first story step.
    const firstStory = data.chapter.steps?.findIndex((s) => s.kind === 'story') ?? -1;
    if (firstStory >= 0 && data.stepIndex === firstStory) {
      this.showOpening(data, reduced, gen, parent, play);
    } else {
      play();
    }
  }

  /** The card shows at once (focus is on Continue); the calendar date follows from a lazy chunk. */
  private showOpening(
    data: StepSceneData,
    reduced: boolean,
    gen: number,
    parent: HTMLElement,
    play: () => void,
  ): void {
    const { chapter } = data;
    const card = new ChapterOpeningCard(
      parent,
      {
        number: displayNumber(chapter.id),
        title: chapter.title,
        era: chapter.era,
        quote: chapter.quote ?? null,
        calendar: null,
      },
      {
        reducedMotion: reduced,
        onContinue: () => {
          card.destroy();
          if (this.card === card) this.card = undefined;
          play();
        },
      },
    );
    this.card = card;
    // Lazy: the cosmic calendar data stays out of the entry chunk.
    void import('../../core/chapterOpening')
      .then(({ chapterOpening }) => {
        if (this.alive && gen === this.generation && this.card === card) {
          card.setCalendar(chapterOpening(chapter).calendar);
        }
      })
      .catch(() => {
        // The card works without the date (a failed chunk load must not be an unhandled rejection).
      });
  }

  /** 3D stage behind the beat; the opaque colour and Phaser stars are only the fallback. */
  private async mountBackdrop(data: StepSceneData, gen: number, reduced: boolean): Promise<void> {
    const isCurrent = (): boolean => this.alive && gen === this.generation;
    const beatId = data.step.kind === 'story' ? data.step.beatId : undefined;
    const art = beatArt(data.chapter.art, data.chapter.beats?.find((b) => b.id === beatId)?.art);
    let stage: Awaited<ReturnType<typeof mountStoryStage>>;
    try {
      stage = await mountStoryStage({
        game: this.game as unknown as GameLike,
        events: this.events as never,
        art,
        reducedMotion: reduced,
        isCurrent,
      });
    } catch {
      // A failed 3D backdrop must never block the story: fall back to stars.
      stage = undefined;
    }
    if (!isCurrent()) return;
    if (stage) {
      this.stage = stage;
      stage.highlightSpeaker(this.speaker);
      this.watchContext();
      return;
    }
    this.cameras.main.setBackgroundColor(0x05060f);
    this.drawStars(this.readReducedMotion());
  }

  /** If the 3D context stays lost for 2 s, fade the star field in. It stays until the next beat. */
  private watchContext(): void {
    const host = peekThreeHost(this.game as unknown as GameLike);
    if (!host) return;
    this.unwatchContext?.();
    this.unwatchContext = watchContextLoss(host, {
      onFallback: () => {
        if (!this.alive || this.stars.length > 0) return;
        this.fadeInStarFallback();
      },
      setTimer: (fn, ms) => this.time.delayedCall(ms, fn),
      clearTimer: (h) => (h as Phaser.Time.TimerEvent).remove(false),
    });
  }

  private fadeInStarFallback(): void {
    const reduced = this.readReducedMotion();
    const fade = starFallbackFade(reduced);
    const { width, height } = this.scale;
    this.veil?.destroy();
    this.veil = this.add.rectangle(width / 2, height / 2, width, height, 0x05060f, 1).setAlpha(0);
    this.veil.setDepth(-1);
    this.tweens.add({ targets: this.veil, alpha: 1, duration: fade.durationMs });
    this.drawStars(reduced, fade.durationMs);
  }

  private drawStars(reduced: boolean, fadeInMs = 0): void {
    const { width, height } = this.scale;
    // The context-loss fade (fadeInMs > 0) takes its twinkle rule from starFallbackFade.
    const twinkle = fadeInMs > 0 ? starFallbackFade(reduced).twinkle : !reduced;
    this.startResize();
    for (const s of starField(STAR_COUNT)) {
      const star = this.add.circle(s.x * width, s.y * height, s.r, 0xffffff, 0.8);
      this.stars.push(star);
      this.starPos.push({ x: s.x, y: s.y });
      if (fadeInMs > 0) {
        star.setAlpha(0);
        this.tweens.add({
          targets: star,
          alpha: 0.8,
          duration: fadeInMs,
          onComplete: () => {
            if (twinkle && star.active) {
              this.tweens.add({
                targets: star,
                alpha: 0.25,
                duration: 1500 + s.phase * 1500,
                yoyo: true,
                repeat: -1,
              });
            }
          },
        });
      } else if (twinkle) {
        this.tweens.add({
          targets: star,
          alpha: 0.25,
          duration: 1500 + s.phase * 1500,
          yoyo: true,
          repeat: -1,
          delay: s.phase * 1500,
        });
      }
    }
  }

  private startResize(): void {
    // The shared teardown-contract fake has a bare size object for scale: skip it there.
    if (this.watchingResize || typeof this.scale.on !== 'function') return;
    this.watchingResize = true;
    this.scale.on(RESIZE_EVENT, this.onResize, this);
  }

  private stopResize(): void {
    if (!this.watchingResize) return;
    this.watchingResize = false;
    this.scale.off(RESIZE_EVENT, this.onResize, this);
  }

  /** The veil and stars follow the game size (stars sit at fractions of it). */
  private onResize(): void {
    const { width, height } = this.scale;
    this.veil?.setPosition(width / 2, height / 2).setSize(width, height);
    this.stars.forEach((star, i) => {
      const p = this.starPos[i];
      if (p) star.setPosition(p.x * width, p.y * height);
    });
  }

  /** The line's speaker glows on stage; the narrator and off-stage speakers light nobody. */
  private speak(speaker: string | null): void {
    this.speaker = speaker === null ? null : speaker.toLowerCase();
    this.stage?.highlightSpeaker(this.speaker);
  }

  private finish(data: StepSceneData): void {
    if (this.done) return;
    this.done = true;
    data.onDone();
  }

  private readReducedMotion(): boolean {
    return readSharedReducedMotion(this.registry);
  }

  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value !== 'boolean') return;
    this.box?.setReducedMotion(value);
    if (value && this.stars.length > 0) {
      // Reduced motion turned on mid-beat: stop the twinkle at a steady alpha. Off restarts nothing.
      this.tweens.killTweensOf(this.stars);
      for (const s of this.stars) s.setAlpha(0.8);
    }
    if (this.stage) this.stage.reducedMotion = value;
  }

  private teardown(): void {
    this.alive = false;
    this.generation++;
    this.stage?.highlightSpeaker(null);
    this.speaker = null;
    this.stage = undefined;
    this.stopResize();
    this.unwatchContext?.();
    this.unwatchContext = undefined;
    this.registry.events.off(
      `changedata-${STORY_REDUCED_MOTION_KEY}`,
      this.onReducedMotionChanged,
      this,
    );
    this.box?.destroy();
    this.box = undefined;
    this.card?.destroy();
    this.card = undefined;
    this.tweens.killAll();
    for (const s of this.stars) s.destroy();
    this.stars = [];
    this.starPos = [];
    this.veil?.destroy();
    this.veil = undefined;
  }
}
