import Phaser from 'phaser';
import type { StepSceneData } from '../Director';
import { uiRootFor } from '../ui/uiRoot';
import { DialogueBox } from '../ui/DialogueBox';
import { ChapterOpeningCard } from '../ui/ChapterOpeningCard';
import { displayNumber } from '../../story/chapters';
import { SceneKey } from './keys';
import { beatArt } from '../../story/types';
import type { ChapterStage, ClearBand } from '../../three/stages/ChapterStage';
import { linesForStep, starField } from './storyBeat';
import { mountStoryStage, starFallbackFade, watchClearBand, watchContextLoss } from './storyStage';
import { peekThreeHost, type GameLike } from '../../three/ThreeHost';
import {
  REDUCED_MOTION_REGISTRY_KEY,
  readReducedMotion as readSharedReducedMotion,
} from '../reducedMotionRead';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../core/design';

/** Optional registry booleans / numbers; reduced motion falls back to the OS setting. */
export const STORY_REDUCED_MOTION_KEY = REDUCED_MOTION_REGISTRY_KEY;
const STAR_COUNT = 80;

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
  private unwatchBand?: () => void;
  /** The part of the picture the box leaves free, kept for a stage that mounts late. */
  private band?: ClearBand;
  private veil?: Phaser.GameObjects.Rectangle;
  /** The current line's speaker, kept so a stage that mounts late still highlights it. */
  private speaker: string | null = null;
  /** This beat's friends who leave (cast id to line id), and those whose line has started. */
  private leaves: Readonly<Record<string, string>> = {};
  private readonly gone = new Set<string>();

  constructor() {
    super(SceneKey.Story);
  }

  create(data: StepSceneData): void {
    // Scene instances are reused on restart: reset all state.
    this.done = false;
    this.stars = [];
    this.veil?.destroy();
    this.veil = undefined;
    this.unwatchContext?.();
    this.unwatchContext = undefined;
    this.unwatchBand?.();
    this.unwatchBand = undefined;
    this.band = undefined;
    this.stage = undefined;
    this.speaker = null;
    this.gone.clear();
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
        onLine: (line) => this.speak(line),
        onDone: () => this.finish(data),
      });
      this.box.show(lines);
      // After show(), so the box is on the page and can be measured.
      this.unwatchBand = watchClearBand(this.box.element, parent, lines, (band) => {
        this.band = band;
        this.stage?.frame(band);
      });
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
    // Set before the first await, so the first line already sees it.
    this.leaves = art?.leaves ?? {};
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
      // Whoever left while the stage was still loading is simply not there.
      for (const who of this.gone) stage.leave(who, true);
      if (this.band) stage.frame(this.band);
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
    this.veil?.destroy();
    this.veil = this.add
      .rectangle(DESIGN_WIDTH / 2, DESIGN_HEIGHT / 2, DESIGN_WIDTH, DESIGN_HEIGHT, 0x05060f, 1)
      .setAlpha(0);
    this.veil.setDepth(-1);
    this.tweens.add({ targets: this.veil, alpha: 1, duration: fade.durationMs });
    this.drawStars(reduced, fade.durationMs);
  }

  private drawStars(reduced: boolean, fadeInMs = 0): void {
    // The context-loss fade (fadeInMs > 0) takes its twinkle rule from starFallbackFade.
    const twinkle = fadeInMs > 0 ? starFallbackFade(reduced).twinkle : !reduced;
    for (const s of starField(STAR_COUNT)) {
      // World positions: the buffer behind this.scale is larger, and the camera zooms to the world.
      const x = s.x * DESIGN_WIDTH;
      const y = s.y * DESIGN_HEIGHT;
      const star = this.add.circle(x, y, s.r, 0xffffff, 0.8);
      this.stars.push(star);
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

  /**
   * A line has started: whoever leaves at it goes, and its speaker glows on stage (the narrator
   * and off-stage speakers light nobody).
   */
  private speak({ id, speaker }: { readonly id: string; readonly speaker: string | null }): void {
    for (const [who, at] of Object.entries(this.leaves)) {
      if (at !== id) continue;
      this.gone.add(who);
      this.stage?.leave(who);
    }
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
    this.gone.clear();
    this.stage = undefined;
    this.unwatchContext?.();
    this.unwatchContext = undefined;
    this.unwatchBand?.();
    this.unwatchBand = undefined;
    this.band = undefined;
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
    this.veil?.destroy();
    this.veil = undefined;
  }
}
