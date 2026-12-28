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
import { CAST_GLYPHS, drawCastGlyph, type CastLook } from '../castGlyph';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { MiniGameScene, type MiniGameSceneData } from '../MiniGameScene';
import { introLine } from '../introLine';

export const FUSION_SCENE_KEY = 'minigame-fusion';

export interface FusionSceneData {
  readonly init: MiniGameInit;
  /** Optional direct callback; the Director may use this or the scene event. */
  readonly onFinish?: (result: MiniGameResult) => void;
}

const CENTRE = { x: DESIGN_WIDTH / 2, y: DESIGN_HEIGHT / 2 };
/**
 * Where the atoms wait: beside the mission line, below Menu and Hint and above the instructions,
 * which leave no other room at the largest text in a small window. Harry is left, like his button.
 */
const HARRY_START = { x: 180, y: 220 };
const HELEN_START = { x: DESIGN_WIDTH - HARRY_START.x, y: HARRY_START.y };

/** The star core. Its brightest paint stays dim enough for pale orbs (3:1) and white text. */
const CORE_R = 245;
const HALO_R = CORE_R + 105;
const CORE_EDGE = 0x6c3428;
const CORE_MID = 0x874520;
const CORE_HEART = 0x9c5a24;
/** The dotted ring around the meeting point, and the dotted lanes' colour. */
const MEET_R = 62;
const GUIDE = 0xffe4b8;

/** A cast orb and its dark edge. */
const ORB_R = 29;
const ORB_EDGE = 3;
const OUTLINE = 0x15101f;
/** The neutron of heavy hydrogen shows half beside Harry. */
const NEUTRON_DX = 32;
/** Heavy hydrogen's partner is not Helen, so it wears no accessory. */
const PLAIN_HYDROGEN: CastLook = { body: CAST_GLYPHS.helen.body, eyes: 2 };

/** A dark halo that keeps white words readable where an orb passes behind them. */
const TEXT_HALO = '0 0 2px #0b0e2a,0 0 3px #0b0e2a,0 0 6px #0b0e2a';

function mix(from: number, to: number, t: number): number {
  const part = (shift: number): number =>
    Math.round(((from >> shift) & 0xff) * (1 - t) + ((to >> shift) & 0xff) * t);
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

/** The soft glow around the core, violet fading into the sky and warm near the star. */
function paintHalo(g: Phaser.GameObjects.Graphics): void {
  for (let i = 0; i <= 11; i += 1) {
    g.fillStyle(mix(0x5a3a8a, 0xb0582a, i / 11), 0.052);
    g.fillCircle(CENTRE.x, CENTRE.y, HALO_R - i * 9);
  }
}

/** One stream of hot gas, curling out from the middle: a band that is thin at both ends. */
function paintStream(g: Phaser.GameObjects.Graphics, start: number, width: number): void {
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const t = i / 24;
    const a = start + t * 2.4;
    const d = 74 + t * (CORE_R - 90);
    const half = (width / 2) * Math.sin(Math.PI * t);
    left.push({ x: CENTRE.x + Math.cos(a) * (d + half), y: CENTRE.y + Math.sin(a) * (d + half) });
    right.push({ x: CENTRE.x + Math.cos(a) * (d - half), y: CENTRE.y + Math.sin(a) * (d - half) });
  }
  // Graphics only reads x and y, though its types ask for Vector2.
  g.fillPoints([...left, ...right.reverse()] as Phaser.Math.Vector2[], true);
}

/** The core as a glowing ball of churning gas, and dots showing where the two atoms meet. */
function paintCore(g: Phaser.GameObjects.Graphics): void {
  const { x, y } = CENTRE;
  // A fuzzy edge: a star has no hard surface line.
  g.fillStyle(CORE_EDGE, 0.16);
  for (let soft = 24; soft >= 4; soft -= 4) g.fillCircle(x, y, CORE_R + soft);
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    g.fillStyle(
      t < 0.5 ? mix(CORE_EDGE, CORE_MID, t * 2) : mix(CORE_MID, CORE_HEART, t * 2 - 1),
      1,
    );
    g.fillCircle(x, y, CORE_R * (1 - 0.8 * t));
  }
  // Soft, uneven puffs around the rim make the edge lick outwards.
  const rng = mulberry32(12);
  for (let i = 0; i < 26; i += 1) {
    const a = ((i + rng() * 0.8) / 26) * Math.PI * 2;
    const r = 26 + rng() * 22;
    g.fillStyle(0xd0762c, 0.045);
    g.fillCircle(x + Math.cos(a) * (CORE_R - 26), y + Math.sin(a) * (CORE_R - 26), r);
    g.fillCircle(x + Math.cos(a) * (CORE_R - 22), y + Math.sin(a) * (CORE_R - 22), r * 0.65);
  }
  for (let i = 0; i < 7; i += 1) {
    const start = (i / 7) * Math.PI * 2;
    g.fillStyle(0xd88a34, 0.09);
    paintStream(g, start, 56);
    g.fillStyle(0xd88a34, 0.06);
    paintStream(g, start + 0.04, 22);
  }
  // A dotted lane from each start, stopping short of the meeting ring.
  g.fillStyle(GUIDE, 0.45);
  for (const from of [HARRY_START, HELEN_START]) {
    const length = Math.hypot(x - from.x, y - from.y);
    for (let d = 75; d < length - MEET_R - 20; d += 30) {
      g.fillCircle(from.x + ((x - from.x) * d) / length, from.y + ((y - from.y) * d) / length, 3);
    }
  }
  g.fillStyle(GUIDE, 0.75);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2;
    g.fillCircle(x + Math.cos(a) * MEET_R, y + Math.sin(a) * MEET_R, 3.5);
  }
}

/** One cast orb in its dark edge, centred on (x, y). */
function paintOrb(g: Phaser.GameObjects.Graphics, x: number, y: number, look: CastLook): void {
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(x, y, ORB_R + ORB_EDGE);
  drawCastGlyph(g, x, y, ORB_R, look);
}

/** A faceless grey ball, lit like the orbs: the neutron. */
function paintNeutron(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.fillStyle(OUTLINE, 1);
  g.fillCircle(x, y, 19);
  g.fillStyle(0x9a9cb0, 1);
  g.fillCircle(x, y, 17);
  g.fillStyle(0xcccccc, 1);
  g.fillCircle(x - 2, y - 2, 14);
  g.fillStyle(0xffffff, 0.6);
  g.fillCircle(x - 6, y - 7, 4.5);
}

/** What the two joins made: light helium, two protons (the faces) and one neutron. */
function paintLightHelium(g: Phaser.GameObjects.Graphics): void {
  paintNeutron(g, 0, -25);
  paintOrb(g, -23, 8, CAST_GLYPHS.harry);
  paintOrb(g, 23, 8, PLAIN_HYDROGEN);
}

/** A soft warm glow with no hard edge, for the moment of fusion. */
function paintBloom(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0xffdf9c, 0.05);
  for (let r = 180; r >= 20; r -= 8) g.fillCircle(0, 0, r);
  g.fillStyle(0xfff4d8, 0.06);
  for (let r = 70; r >= 14; r -= 6) g.fillCircle(0, 0, r);
}

/** The halo and the core never move apart, so they are one picture. */
function paintStar(g: Phaser.GameObjects.Graphics): void {
  paintHalo(g);
  paintCore(g);
}

/** Tight boxes around what each paint function draws. The star's reaches out to both lanes. */
const STAR_BOX: StillBox = {
  x: CENTRE.x - 400,
  y: CENTRE.y - HALO_R,
  width: 800,
  height: 2 * HALO_R,
};
const ORB_BOX: StillBox = { x: -33, y: -33, width: 66, height: 66 };
const NEUTRON_BOX: StillBox = { x: -20, y: -20, width: 40, height: 40 };
const HELIUM_BOX: StillBox = { x: -56, y: -45, width: 112, height: 86 };
const BLOOM_BOX: StillBox = { x: -181, y: -181, width: 362, height: 362 };

/** The cast pictures that follow the two atoms, and the one shown after the win. */
interface Pictures {
  readonly harry: Phaser.GameObjects.Image;
  readonly helen: Phaser.GameObjects.Image;
  /** Round 2's new hydrogen, in Helen's place. */
  readonly hydrogen: Phaser.GameObjects.Image;
  readonly neutron: Phaser.GameObjects.Image;
  readonly helium: Phaser.GameObjects.Image;
}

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
  /** High contrast keeps the plain black stage: no star, no bloom. Follows the setting live. */
  private highContrast = false;
  /** The star and the bloom, which high contrast goes without. */
  private backdrop: StillArt[] = [];
  private pictures: Pictures | null = null;
  /** The running bloom, at most one. */
  private glow: Phaser.GameObjects.Image | null = null;
  private blooming = false;
  /** Every still picture, destroyed on shutdown. */
  private stills: StillArt[] = [];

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
    this.pictures = null;
    this.glow = null;
    this.blooming = false;
    this.stills = [];
    this.backdrop = [];
  }

  preload(): void {
    // Normally Preload has loaded the electron; standalone runs load it here.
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

    // html[data-high-contrast="true"]; later changes arrive in onHighContrastChange.
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.paintStage();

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
      this.endBloom();
      for (const art of this.stills.splice(0)) art.destroy();
      for (const art of this.backdrop.splice(0)) art.destroy();
      this.pictures = null;
      this.glow = null;
      this.msg = null;
      this.harryBtn = null;
      this.helenBtn = null;
    });
  }

  /** A still picture, painted once into a texture. It is moved and shown, never redrawn. */
  private still(
    name: string,
    depth: number,
    box: StillBox,
    paint: StillPaint,
  ): Phaser.GameObjects.Image {
    const art = stillArt(this, `fusion-${name}`, box, paint);
    this.stills.push(art);
    return art.image.setDepth(depth);
  }

  /**
   * What differs with high contrast, made to match `highContrast`: the atoms' outlines, or the star
   * and the bloom. A running bloom ends here.
   */
  private paintLook(): void {
    this.endBloom();
    this.glow = null;
    for (const art of this.backdrop.splice(0)) art.destroy();
    this.outlines?.destroy();
    this.outlines = null;
    if (this.highContrast) {
      this.outlines = this.add.graphics().setDepth(5);
      this.drawOutlines(); // now: a paused scene gets no update()
      return;
    }
    const star = stillArt(this, 'fusion-star', STAR_BOX, paintStar);
    const bloom = stillArt(this, 'fusion-bloom', BLOOM_BOX, paintBloom);
    this.backdrop = [star, bloom];
    star.image.setDepth(-7);
    this.glow = bloom.image.setDepth(-2).setPosition(CENTRE.x, CENTRE.y).setVisible(false);
  }

  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.paintLook();
  }

  /** The star behind everything, and the cast where the two atoms are. */
  private paintStage(): void {
    this.paintLook();
    // Orbs sit between the far and near halves of the electrons' orbits (depth -1 and 1).
    const orb = (name: string, look: CastLook): Phaser.GameObjects.Image =>
      this.still(name, 0.75, ORB_BOX, (g) => paintOrb(g, 0, 0, look));
    this.pictures = {
      neutron: this.still('neutron', 0.6, NEUTRON_BOX, (g) => paintNeutron(g, 0, 0)),
      harry: orb('harry', CAST_GLYPHS.harry),
      helen: orb('helen', CAST_GLYPHS.helen),
      hydrogen: orb('hydrogen', PLAIN_HYDROGEN),
      helium: this.still('helium', 2, HELIUM_BOX, paintLightHelium).setPosition(CENTRE.x, CENTRE.y),
    };
    this.showPictures(false, false);
    this.placePictures();
  }

  /** `second`: heavy hydrogen meets a new hydrogen. `won`: only the light helium is left. */
  private showPictures(second: boolean, won: boolean): void {
    const p = this.pictures;
    if (!p) return;
    p.harry.setVisible(!won);
    p.helen.setVisible(!won && !second);
    p.hydrogen.setVisible(!won && second);
    p.neutron.setVisible(!won && second);
    p.helium.setVisible(won);
  }

  private placePictures(): void {
    const p = this.pictures;
    if (!p || !this.actors) return;
    const first = this.actors.harry.position;
    p.harry.setPosition(first.x, first.y);
    p.neutron.setPosition(first.x + NEUTRON_DX, first.y);
    const second = this.actors.helen.position;
    p.helen.setPosition(second.x, second.y);
    p.hydrogen.setPosition(second.x, second.y);
  }

  update(time: number): void {
    // Reduced motion holds the electrons still; read live so a mid-game switch applies.
    const t = this.miniInit.reducedMotion ? 0 : time;
    this.actors?.harry.syncOrbit(t);
    this.actors?.helen.syncOrbit(t);
    this.placePictures();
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
    // `won` is set at the second launch; the outlines stay until the atoms meet (the reveal).
    if (!this.actors || (this.state.status === 'won' && !this.revealing)) return;
    const hp = this.actors.harry.position;
    const lp = this.actors.helen.position;
    g.lineStyle(4, 0xffff00, 1);
    g.strokeRect(hp.x - 34, hp.y - 34, 68, 68);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeCircle(lp.x, lp.y, 34);
  }

  protected override onReducedMotionChange(on: boolean): void {
    if (!on) return; // OFF does not restart anything mid-game.
    this.endBloom();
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
      this.bloom();
      this.actors.harry.setHidden(true);
      this.actors.helen.setHidden(true);
      this.showPictures(true, true);
      this.say(FUSION_LINES.won);
      this.win();
      this.scrollFromKeepGoing();
      return;
    }
    if (this.state.status === 'aiming' && this.state.joins < JOINS_NEEDED) {
      // First join done: sparks, then back to the start for a round with less time to spare.
      this.burst();
      this.bloom();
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
   * Round 2: Harry is the joined pair (heavy hydrogen, a neutron beside him) and Helen is the new
   * hydrogen. The launch buttons are renamed so the DOM says the same. Round 1 is unchanged.
   */
  private showRoundLook(): void {
    const second = this.state.joins >= 1;
    this.showPictures(second, false);
    if (this.harryBtn)
      this.harryBtn.textContent = second
        ? FUSION_LINES.launchHeavyHydrogen
        : FUSION_LINES.launchHarry;
    if (this.helenBtn)
      this.helenBtn.textContent = second
        ? FUSION_LINES.launchNewHydrogen
        : FUSION_LINES.launchHelen;
    this.fit();
  }

  /**
   * Places the words and buttons clear of the Privacy link and under the mission line. In a short
   * window with large text they are taller than the room there (T-2108): the two buttons then share
   * one row with slimmer sides, and the words scroll in what is left.
   */
  private fit(): void {
    const row = this.harryBtn?.parentElement;
    const words = this.msg?.parentElement;
    const root = words?.parentElement;
    if (!row || !words || !root) return;
    const sides = (padding: string): void => {
      for (const button of [this.harryBtn, this.helenBtn])
        if (button) button.style.padding = padding;
    };
    const scrolled = words.scrollTop;
    // Measured as if nothing had moved, so the answer cannot flip between two calls.
    row.style.display = row.style.justifyContent = row.style.paddingRight = '';
    words.style.maxHeight = words.style.overflowY = words.style.pointerEvents = '';
    sides('0 16px');
    this.clearPrivacyLink(row);
    const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    if (!mission) return;
    const edge = mission.offsetTop + mission.offsetHeight;
    if (!(root.offsetTop < edge)) return; // it fits, or there is no layout (test double)
    row.style.display = 'flex';
    row.style.justifyContent = 'center';
    sides('0 8px');
    this.clearPrivacyLink(row);
    const room = root.offsetTop + root.offsetHeight - edge - row.offsetHeight;
    words.style.maxHeight = `${Math.max(32, room)}px`;
    words.style.overflowY = 'auto';
    words.style.pointerEvents = 'auto'; // for the wheel and the scrollbar
    words.scrollTop = scrolled;
  }

  /**
   * The fixed Privacy link sits bottom right, over the game. When a launch button would be under it
   * (long names, large text, small window) the two share the room left of it, their words wrapping.
   */
  private clearPrivacyLink(row: HTMLElement): void {
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (!link) return;
    const under = [this.harryBtn, this.helenBtn].some((button) => {
      const r = button?.getBoundingClientRect();
      return (
        r &&
        r.right > link.left &&
        r.left < link.right &&
        r.bottom > link.top &&
        r.top < link.bottom
      );
    });
    if (!under) return;
    row.style.display = 'flex';
    row.style.justifyContent = 'center';
    row.style.paddingRight = `${Math.ceil(row.getBoundingClientRect().right - link.left)}px`;
  }

  /** Arrow keys on the game's buttons, which cannot scroll themselves, scroll the words. */
  private readonly scrollWords = (event: KeyboardEvent): void => {
    const words = this.msg?.parentElement;
    const way = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (!words || !way || words.style.overflowY !== 'auto') return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    // Short of the box by about a line, so no line is skipped.
    words.scrollTop += way * Math.max(8, words.clientHeight - 32);
  };

  /** A win moves the focus to Keep going, outside this game's group: the arrows work there too. */
  private scrollFromKeepGoing(): void {
    const frame = this.harryBtn?.parentElement?.parentElement?.parentElement;
    const keep = frame?.querySelectorAll<HTMLElement>('[data-keep-going]')[0];
    keep?.addEventListener('keydown', this.scrollWords);
  }

  /** Text size, zoom and window changes move the buttons or the link; all of it stops on shutdown. */
  private watchButtons(root: HTMLElement): void {
    let frame = 0;
    const later = (): void => {
      // A frame later: resizing what is observed inside the callback raises a window error.
      if (typeof requestAnimationFrame !== 'function') return this.fit();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => this.fit());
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

  /**
   * The moment of fusion: a soft warm glow that fades in and then out, never a flash. It swells
   * a little too; with reduced motion it only fades.
   */
  private bloom(): void {
    this.endBloom();
    const glow = this.glow;
    if (!glow) return; // High contrast has none.
    const calm = this.miniInit.reducedMotion;
    glow
      .setAlpha(0)
      .setScale(calm ? 1 : 0.6)
      .setVisible(true);
    this.blooming = true;
    this.tweens.add({
      targets: glow,
      alpha: calm ? 0.65 : 0.85,
      ...(calm ? {} : { scale: 1.15 }),
      duration: 450,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: glow,
          alpha: 0,
          duration: 1100,
          ease: 'Sine.easeInOut',
          onComplete: () => this.endBloom(),
        });
      },
    });
  }

  /** Stops the glow and hides it, ready for the next fusion. */
  private endBloom(): void {
    if (!this.glow || !this.blooming) return;
    this.blooming = false;
    this.tweens.killTweensOf(this.glow);
    this.glow.setVisible(false);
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
    root.style.cssText = `position:absolute;left:0;right:0;bottom:12px;text-align:center;color:#fff;font:${uiFont(1.25)} sans-serif;pointer-events:none;text-shadow:${TEXT_HALO};`;
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:0 auto 8px;max-width:640px;';
    // A box of their own: it scrolls when the room runs out, and stays out of the Tab order.
    const words = document.createElement('div');
    words.setAttribute('tabindex', '-1');
    introLine(this.miniInit.spec, words);
    words.append(msg);
    root.append(words);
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
    // An atom can brush the base's mission line at large text, so it gets the same halo.
    const mission = root.parentElement?.querySelectorAll<HTMLElement>('[data-mission]')[0];
    if (mission) mission.style.textShadow = TEXT_HALO;
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', FUSION_LINES.groupLabel);
    root.addEventListener('keydown', this.scrollWords);
    this.fit();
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
    if (!this.msg) return;
    this.msg.textContent = text;
    this.fit();
    // A new message is read from its top.
    const words = this.msg.parentElement;
    if (words) words.scrollTop = 0;
  }
}
