import { HIT_CSS, uiFont } from '../../../core/uiScale';
import { mulberry32, randomTilt } from '../../../core/rng';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../../../core/design';
import {
  JOINS_NEEDED,
  TRAVEL_MS,
  hintFor,
  launch,
  newFusion,
  retry,
  type FusionState,
  type HydrogenId,
} from '../../../core/fusion';
import type { MiniGameInit, MiniGameResult } from '../../../story/types';
import { FUSION_LINES } from '../../../story/miniGameLines';
import { IMAGES } from '../../assets';
import { ensureParticleTexture, PARTICLE_KEY } from '../../ui/particleTexture';
import { Hydrogen } from '../../actors/Hydrogen';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';
import { introLine } from '../introLine';

export const FUSION_SCENE_KEY = 'minigame-fusion';

export interface FusionSceneData {
  readonly init: MiniGameInit;
  /** Optional direct callback; the Director may use this or the scene event. */
  readonly onFinish?: (result: MiniGameResult) => void;
}

const CENTRE = { x: DESIGN_WIDTH / 2, y: DESIGN_HEIGHT / 2 };
const HARRY_START = { x: DESIGN_WIDTH / 2, y: 90 };
const HELEN_START = { x: 120, y: 360 };

export class FusionGame extends MiniGameScene {
  private state: FusionState = newFusion();
  private actors: Record<HydrogenId, Hydrogen> | null = null;
  /** Burst sparks still tweening, so reduced motion can snap them away. */
  private sparks: Phaser.GameObjects.Image[] = [];
  /** High-contrast outlines (null in normal mode). */
  private outlines: Phaser.GameObjects.Graphics | null = null;
  private msg: HTMLElement | null = null;
  private harryBtn: HTMLButtonElement | null = null;
  private helenBtn: HTMLButtonElement | null = null;
  /** True from the second tap until the outcome shows; taps are ignored meanwhile. */
  private revealing = false;
  /** The first miss in each attempt is free: hint and re-aim, no panel. Reset on retry. */
  private freeMissUsed = false;

  constructor() {
    super(FUSION_SCENE_KEY);
  }

  override init(data: MiniGameSceneData): void {
    const init = data.init;
    super.init({ init, onFinish: data.onFinish } satisfies MiniGameSceneData);
    this.state = newFusion(init.difficulty);
    this.actors = null;
    this.sparks = [];
    this.outlines = null;
    this.msg = null;
    this.harryBtn = null;
    this.helenBtn = null;
    this.revealing = false;
  }

  preload(): void {
    // Normally Preload has loaded these; standalone runs load them here.
    if (!this.textures.exists('redBall')) this.load.image('redBall', IMAGES.redBall);
    if (!this.textures.exists('blueBall')) this.load.image('blueBall', IMAGES.blueBall);
    ensureParticleTexture(this);
  }

  protected build(): void {
    this.freeMissUsed = false;
    const rng = mulberry32(this.miniInit.seed);
    const reduced = this.miniInit.reducedMotion;
    const make = (id: HydrogenId, start: { x: number; y: number }): Hydrogen =>
      new Hydrogen(this, start, CENTRE, randomTilt(rng), TRAVEL_MS[id], reduced, () =>
        this.tap(id),
      );
    this.actors = { harry: make('harry', HARRY_START), helen: make('helen', HELEN_START) };

    // html[data-high-contrast="true"], read once here.
    if (
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true'
    )
      this.outlines = this.add.graphics().setDepth(5);

    this.buildDom();
    this.say(this.miniInit.spec.howToPlay);

    // Keyboard fallback: H for Harry, L for Helen.
    const keyboard = this.input.keyboard;
    // Launch keys act once per press: a held key's repeats are ignored.
    const onH = (e?: { repeat?: boolean }): void => {
      if (!e?.repeat) this.tap('harry');
    };
    const onL = (e?: { repeat?: boolean }): void => {
      if (!e?.repeat) this.tap('helen');
    };
    keyboard?.on('keydown-H', onH);
    keyboard?.on('keydown-L', onL);
    this.onTeardown(() => {
      this.sparks = [];
      if (this.outlines?.scene) this.outlines.destroy();
      this.outlines = null;
      keyboard?.off('keydown-H', onH);
      keyboard?.off('keydown-L', onL);
      this.actors?.harry.destroy();
      this.actors?.helen.destroy();
      this.actors = null;
      this.msg = null;
      this.harryBtn = null;
      this.helenBtn = null;
    });
  }

  update(time: number): void {
    // Reduced motion holds the electrons still; read live so a mid-game switch applies.
    const t = this.miniInit.reducedMotion ? 0 : time;
    this.actors?.harry.syncOrbit(t);
    this.actors?.helen.syncOrbit(t);
    this.drawOutlines();
  }

  /**
   * High contrast: Harry gets a bright-yellow square outline and Helen a white round one, so the
   * two differ by shape and not only by colour. Strokes are 4 px, opaque, and follow the atoms.
   */
  private drawOutlines(): void {
    const g = this.outlines;
    if (!g) return;
    g.clear();
    if (!this.actors || this.state.status === 'won') return;
    const hp = this.actors.harry.position;
    const lp = this.actors.helen.position;
    g.lineStyle(4, 0xffff00, 1);
    g.strokeRect(hp.x - 34, hp.y - 34, 68, 68);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeCircle(lp.x, lp.y, 34);
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (!on) return; // OFF does not restart anything mid-game.
    // Snap running burst sparks to their end state (faded out).
    for (const spark of this.sparks.splice(0)) {
      this.tweens.killTweensOf(spark);
      spark.destroy();
    }
  }

  private tap(id: HydrogenId): void {
    if (this.isFinished || this.revealing || !this.actors || this.state.status !== 'aiming') return;
    const before = this.state;
    const now = this.time.now;
    const next = launch(before, id, now);
    if (next === before) return;
    this.state = next;
    this.actors[id].launch(() => {});
    // The second tap judges the round (a join starts the next round with launches cleared).
    if (next.status !== 'aiming' || next.joins > before.joins) {
      this.revealing = true;
      // Both are on their way; reveal the outcome when the slower one lands.
      const other: HydrogenId = id === 'harry' ? 'helen' : 'harry';
      const firstLaunch = before.launches[other] ?? 0;
      const last = Math.max(firstLaunch + TRAVEL_MS[other], now + TRAVEL_MS[id]);
      this.time.delayedCall(Math.max(0, last - this.time.now) + 30, () => this.reveal());
    }
  }

  private reveal(): void {
    if (!this.actors || this.isFinished) return;
    this.revealing = false;
    if (this.state.status === 'won') {
      this.burst();
      this.actors.harry.setHidden(true);
      this.actors.helen.setHidden(true);
      this.say(FUSION_LINES.won);
      this.win();
      return;
    }
    if (this.state.status === 'aiming' && this.state.joins < JOINS_NEEDED) {
      // First join done: sparks, then back to the start for a round with less time to spare.
      this.burst();
      this.actors.harry.reset();
      this.actors.helen.reset();
      this.showRoundLook();
      this.say(FUSION_LINES.firstJoin);
      this.harryBtn?.focus();
      return;
    }
    // Miss: gentle, no penalty. The first one shows the hint and lets the child re-aim; the
    // second brings the shared panel with Retry and (from 2 misses) Skip.
    const hint = hintFor(this.state);
    if (!this.freeMissUsed) {
      this.freeMissUsed = true;
      this.state = retry(this.state);
      this.actors.harry.reset();
      this.actors.helen.reset();
      this.showRoundLook();
      this.say(hint);
      this.harryBtn?.focus();
      return;
    }
    this.say(hint);
    this.missed();
  }

  protected resetAttempt(): void {
    this.freeMissUsed = false;
    // "Try it easier" switches difficulty between attempts: take the wider window.
    if (this.state.difficulty !== this.miniInit.difficulty)
      this.state = { ...this.state, difficulty: this.miniInit.difficulty };
    if (!this.actors || this.state.status !== 'missed') return;
    this.state = retry(this.state);
    this.actors.harry.reset();
    this.actors.helen.reset();
    this.showRoundLook();
    this.say(this.miniInit.spec.howToPlay);
    // The attempt panel took focus on the miss; hand it back to the first launch button.
    this.harryBtn?.focus();
  }

  /**
   * Round 2: Harry is the joined pair (heavy hydrogen, a two-dot core) and Helen is the new
   * hydrogen. The launch buttons are renamed so the DOM says the same. Round 1 is unchanged.
   */
  private showRoundLook(): void {
    const second = this.state.joins >= 1;
    this.actors?.harry.setHeavy(second);
    if (this.harryBtn)
      this.harryBtn.textContent = second
        ? FUSION_LINES.launchHeavyHydrogen
        : FUSION_LINES.launchHarry;
    if (this.helenBtn)
      this.helenBtn.textContent = second
        ? FUSION_LINES.launchNewHydrogen
        : FUSION_LINES.launchHelen;
    this.clearPrivacyLink();
  }

  /**
   * The fixed Privacy link sits bottom right, over the game. When a launch button would be under it
   * (long names, large text, small window) the two share the room left of it, their words wrapping.
   */
  private clearPrivacyLink(): void {
    const row = this.harryBtn?.parentElement;
    if (!row) return;
    // Measured as if nothing had moved, so the answer cannot flip between two calls.
    row.style.display = row.style.justifyContent = row.style.paddingRight = '';
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = [this.harryBtn, this.helenBtn].some((button) => {
      const r = button?.getBoundingClientRect();
      return (
        r && r.right > link.left && r.left < link.right && r.bottom > link.top && r.top < link.bottom
      );
    });
    if (!under) return;
    row.style.display = 'flex';
    row.style.justifyContent = 'center';
    row.style.paddingRight = `${Math.ceil(row.getBoundingClientRect().right - link.left)}px`;
  }

  /** Text size, zoom and window changes move the buttons or the link; all of it stops on shutdown. */
  private watchButtons(root: HTMLElement): void {
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.clearPrivacyLink();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.clearPrivacyLink());
    };
    // After the stage frame's own listener, so the frame is already on the new canvas box.
    const scale = this.game.scale;
    scale.on('resize', later);
    let watch: ResizeObserver | undefined;
    if (typeof ResizeObserver === 'function') {
      watch = new ResizeObserver(later);
      const link = document.getElementById?.('privacy-link');
      for (const node of [root, link, this.harryBtn, this.helenBtn]) if (node) watch.observe(node);
    }
    this.onTeardown(() => {
      scale.off('resize', later);
      watch?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    });
  }

  /** Radial sparks. With reduced motion: a single soft fade, no travel. */
  private burst(): void {
    const reduced = this.miniInit.reducedMotion;
    const count = reduced ? 1 : 14;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spark = this.add
        .image(CENTRE.x, CENTRE.y, PARTICLE_KEY)
        .setScale(reduced ? 3 : 0.6)
        .setDepth(10);
      this.sparks.push(spark);
      this.tweens.add({
        targets: spark,
        ...(reduced ? {} : { x: CENTRE.x + Math.cos(a) * 160, y: CENTRE.y + Math.sin(a) * 160 }),
        alpha: 0,
        duration: reduced ? 900 : 700,
        onComplete: () => {
          this.sparks = this.sparks.filter((s) => s !== spark);
          spark.destroy();
        },
      });
    }
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-fusion-ui', '');
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;`;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    introLine(this.miniInit.spec, root);
    root.append(msg);
    const harryBtn = this.launchButton(FUSION_LINES.launchHarry, 'harry', 'H');
    this.harryBtn = harryBtn;
    const helenBtn = this.launchButton(FUSION_LINES.launchHelen, 'helen', 'L');
    this.helenBtn = helenBtn;
    // A row of their own, so they can step aside from the Privacy link without moving the text.
    const row = document.createElement('div');
    row.append(harryBtn, helenBtn);
    root.append(row);
    this.mountOverlay(root);
    this.msg = msg;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', FUSION_LINES.groupLabel);
    this.clearPrivacyLink();
    this.watchButtons(root);
    harryBtn.focus();
  }

  /** A real button so switch, screen-reader and small-phone players can launch an atom. */
  private launchButton(label: string, id: HydrogenId, key: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-keyshortcuts', key);
    button.style.cssText = `pointer-events:auto;margin:0 6px;padding:0 16px;font:${uiFont(1.1)} sans-serif;`;
    button.style.minHeight = HIT_CSS;
    button.style.minWidth = HIT_CSS;
    // The overlay (and so the button and its listener) is removed on shutdown.
    button.addEventListener('click', () => this.tap(id));
    return button;
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
  }
}
