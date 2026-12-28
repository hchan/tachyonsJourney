import { stringSkipVisibleLine } from '../../../story/miniGameLines';
import { computeUiScale, uiFont } from '../../../core/uiScale';
import { SOUND_CUE_EVENT } from '../../../core/audio/cueEvents';
import { stringNoteId } from '../../../core/audio/stringNotes';
import Phaser from 'phaser';
import {
  STRING_START,
  beadPositions,
  isStringEnd,
  stepString,
  STRING_TUNING,
  type StringDifficulty,
  type StringState,
} from '../../../core/stringPath';
import { MiniGameScene } from '../MiniGameScene';
import { winSparkle } from '../winSparkle';
import { introLine } from '../introLine';
import { CAST_GLYPHS, drawCastGlyph, type CastLook } from '../castGlyph';
import { stillArt, type StillArt, type StillBox, type StillPaint } from '../stillArt';
import { beadCountText, beadLabel, beadText, memoryBeads, type MemoryBead } from './beads';
import { mountStringStage } from './stringStage';
import type { StringStage } from '../../../three/stages/StringStage';
import type { ChapterId } from '../../../story/types';

export const STRING_SCENE_KEY = 'minigame-string';

const W = 1280;
const H = 720;
const X0 = 100;
const X1 = W - 100;
const MID_Y = H / 2;
const SWAY_PX = 40;
const STEER_RANGE_PX = 220;
const MAX_STEP_MS = 100;
/** The text block's backing: dark enough that white text stays at 4.5:1 over a white star. */
const TEXT_BACKING = 'rgba(20,30,60,0.75)';
/** Behind the mission line's words above normal Text size: inline, so each line is as wide as its words. */
const MISSION_BACKING = `background:${TEXT_BACKING};border-radius:8px;padding:0 8px;box-decoration-break:clone;-webkit-box-decoration-break:clone;`;
/**
 * A stage narrower than this (CSS px) has the two faces beside the sound caption at the largest
 * text: there the longest caption is 272 wide, and the faces are 286 apart at 640 but 269 at 600,
 * 225 at 533 and 177 at 480. The stage decides, not the text block: whether the block is squeezed
 * depends on the mission line's length, and the faces do not move with it.
 */
const FACES_BESIDE_CAPTION_PX = 620;
/**
 * There the caption is smaller and its foot stays at 68 (CSS px): at 480x270 the faces end at 35,
 * the progress bar at 9 and the mission words start at 72 or lower. One line passes under the
 * faces, and two are narrow enough to pass between them. It never starts above 12 (68 - 56), so
 * a longer one stays on the screen and runs down instead. It sets its place inline, hence
 * !important. Only at the largest text: at other sizes the words can start higher.
 */
const BESIDE_FACES_CAPTION_CSS =
  'html[data-text-size="max"] .ui-root > .sound-caption{top:68px !important;transform:translate(-50%,max(-100%,-56px)) !important;' +
  `font-size:min(20px,${uiFont(1)}) !important;padding:4px 8px !important;` +
  'white-space:normal !important;max-width:168px !important;box-sizing:border-box !important}';
/** The shared caption's own top and padding (rem) and line height, as SoundCaption sets them. */
const CAPTION_TOP_REM = 0.75;
const CAPTION_PAD_REM = 0.25;
const CAPTION_LINE = 1.2;
/** Kept above a caption that has moved, CSS px: under the progress bar or the mission line. */
const CAPTION_GAP_PX = 4;
/** The text column: the intro's 720px at normal size, wider at large text so the block stays low. */
const TEXT_COLUMN = 'max(720px,min(45rem,100% - 7rem - 16px))';
const BLOCK_WIDTH = `calc(${TEXT_COLUMN} + 16px)`;
/** A friend's radius when reached with room to spare; pictures are painted at this size. */
const FRIEND_R = 27;
/** A friend still on the string, and a reached one with no room to rise. */
const FRIEND_SMALL_R = 19;
/** As small as that gets, on a string squeezed between the mission line and the text block. */
const FRIEND_MIN_R = 13;
/** Pictures with pixel positions of their own are drawn for this radius, then scaled up. */
const DRAWN_R = 19;
/** The ring round a friend whose picture stays inside its body. */
const RING_R = FRIEND_R + 3;
/** The widest ring round a friend: Molly's, outside her ears and acorn. */
const WIDEST_RING_R = 37;
/** A friend's `ring` is this much wider than its picture. */
const RING_MARGIN = RING_R - FRIEND_R;
/** How far a reached friend rises off the string at the least, leaving a lit bead where it was. */
const FRIEND_LIFT_PX = 38;
/** A wide ring rises this much more than its radius, so that it still clears the lit bead. */
const THREAD_PX = 8;
/** Tachyon is a friend's full size, with a pale rim so that he is easy to find among them. */
const TACHYON_PX = FRIEND_R + 3;
/** How close steering brings the judged point to an edge; his picture stops its radius short. */
const STEER_EDGE_PX = 19;
/** A pointer this close to him, or to where he rests and hangs from, does not steer him away (game px). */
const STEER_DEAD_PX = 12;
/** Too small to move him, but not 0, which would drift him home. */
const HOLD_STEER = Number.MIN_VALUE;
const TACHYON_RIM = 0xfff6dc;
/** Full Up or Down always moves his picture at least this far, in CSS px, to be seen. */
const MIN_TRAVEL_CSS_PX = 5;
/** As small as he gets to stay under the mission line: no smaller than any waiting friend. */
const TACHYON_UNDER_R = 14;

// `css` below is the canvas's CSS px per game px: small windows need wider lines in game px.
/** The reached ring is at least 2 CSS px wide, with a dark gap inside it. */
const ringWidth = (css: number): number => Math.max(3, 2 / css);
const ringGap = (css: number): number => Math.max(1.5, 1.5 / css);
const ringRadius = (ring: number, scale: number, css: number): number =>
  (ring - RING_MARGIN) * scale + ringGap(css) + ringWidth(css) / 2;
const beadRadius = (css: number): number => Math.max(6, 3 / css);
/** How far a friend of radius `r`, still on the string, reaches from it, ring and all. */
const friendReach = (css: number, r: number): number =>
  Math.ceil(ringRadius(WIDEST_RING_R, r / FRIEND_R, css) + ringWidth(css) / 2);
/** The radius of a friend on the string, `band` px of room between mission line and block. */
const friendSize = (band: number, css: number): number => {
  const scale = (band / 2 - ringGap(css) - ringWidth(css)) / (WIDEST_RING_R - RING_MARGIN);
  return Math.max(FRIEND_MIN_R, Math.min(FRIEND_SMALL_R, Math.floor(scale * FRIEND_R)));
};
/** How far a friend rises off the string when there is room for all of it. */
const liftFor = (ring: number, css: number): number =>
  Math.max(FRIEND_LIFT_PX, ringRadius(ring, 1, css) + Math.max(THREAD_PX, beadRadius(css) + 2));
/** The room above the string (beyond friendReach) that a full rise needs. */
const liftRoom = (css: number, r: number): number =>
  Math.ceil(liftFor(WIDEST_RING_R, css) + ringRadius(WIDEST_RING_R, 1, css) + ringWidth(css) / 2) -
  friendReach(css, r);

/** Kept between a button and the progress bar, or the ring of an end friend. */
const BUTTON_GAP_PX = 8;
/** The page's focus ring reaches this far out of a button (3px wide, 2px off it), in CSS px. */
const RING_PX = 5;
/** Skip's place under the text, and the room that margin takes. */
const SKIP_MARGIN = '6px auto 0';
const SKIP_MARGIN_PX = 6;
/** The block's top and bottom padding when it is squeezed (see squeezeBlock). */
const SQUEEZE_PAD_PX = 2;
/** The squeezed text box keeps room for a few words; Skip drops below it rather than take that. */
const SQUEEZE_BOX_MIN_WIDTH = 'min(5em,100%)';
/** A slim scrollbar, so that beside one line of words it does not look like a text cursor. */
const SQUEEZE_SCROLLBAR = 'scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.7) transparent;';
/** The progress bar across the top. */
const BAR_Y = 16;
const BAR_H = 8;
/** The shell's Menu button: it sits on the UI root, outside this game's overlay. */
const MENU_SELECTOR = '.ui-root > [aria-haspopup="dialog"]';
/** The text block's gap from the bottom of the screen, and its own padding above and below. */
const BLOCK_BOTTOM_PX = 8;
const BLOCK_PAD_PX = 4;
/** Under the mission line a capped block leaves this much for the string (game px)... */
const STRING_ROOM_PX = 37;
/** ...and this much more when its text has to scroll. */
const SCROLL_CLEAR_PX = 24;
/** The least a scrolling box is ever given: one touch target. */
const MIN_BOX_PX = 44;
/** Kept between the block's text and the Privacy link. */
const LINK_GAP_PX = 4;
/** The scrolling box's name for screen readers. */
export const TEXT_BOX_LABEL = 'Instructions and messages';

/** One friend's picture, painted round (0, 0). `ring` is the reached ring round it. */
interface FriendPicture {
  readonly box: StillBox;
  readonly ring: number;
  readonly paint: StillPaint;
}

type FriendName =
  | 'girl-tachyon'
  | 'harry-and-helen'
  | 'garry'
  | 'garry-green'
  | 'earth'
  | 'molly'
  | 'scientist'
  | 'ingrid'
  | 'stars';

/** Who each chapter's memory names. Garry is violet until he turns green in chapter 4. */
export const BEAD_FRIENDS: Partial<Record<ChapterId, FriendName>> = {
  'ch01-she-said-yes': 'girl-tachyon',
  'ch02-lost-and-alone': 'harry-and-helen',
  'ch03-birth-of-gamma-ray': 'garry',
  'ch04-escape-into-the-vacuum': 'garry-green',
  'ch05-goldilocks-zone': 'garry-green',
  'ch06-circle-of-life': 'garry-green',
  'ch07-a-planet-called-earth': 'earth',
  'ch08-dinosaurs-to-mammals': 'molly',
  'ch09-smartest-man': 'scientist',
  'ch10-the-runaway-galaxies': 'ingrid',
  'ch11-war-within-the-universe': 'stars',
};

const around = (r: number): StillBox => ({ x: -r, y: -r, width: 2 * r, height: 2 * r });

/** A cast orb as a whole picture. */
const orb = (look: CastLook): FriendPicture => ({
  box: around(FRIEND_R + 2),
  ring: RING_R,
  paint: (g) => drawCastGlyph(g, 0, 0, FRIEND_R, look),
});

/** A picture drawn for radius DRAWN_R, painted at FRIEND_R. */
const grown =
  (paint: StillPaint): StillPaint =>
  (g) => {
    g.scaleCanvas(FRIEND_R / DRAWN_R, FRIEND_R / DRAWN_R);
    paint(g);
  };

/** Molly's ears stand above her body: she sits a little low, in the middle of her ring. */
const MOLLY_DOWN = FRIEND_R * 0.15;

/** A little Earth: sea, land and cloud, with no face. */
const paintEarth: StillPaint = (g) => {
  g.fillStyle(0x3f8fe0, 1).fillCircle(0, 0, DRAWN_R);
  g.fillStyle(0x5cc46e, 1);
  g.fillEllipse(-7, -7, 15, 11);
  g.fillEllipse(-3, -1, 9, 10);
  g.fillEllipse(8, 5, 13, 15);
  g.fillEllipse(-7, 11, 9, 6);
  g.fillStyle(0xffffff, 0.85);
  g.fillEllipse(5, -9, 14, 5);
  g.fillEllipse(-8, 4, 12, 4);
  g.fillStyle(0xffffff, 0.2).fillCircle(-6, -7, 7);
  g.lineStyle(2, 0xbfe2ff, 0.9).strokeCircle(0, 0, DRAWN_R - 1);
};

/** A chubby five-pointed star with round tips and a small shine. */
function paintStarShape(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
  const points: { x: number; y: number }[] = [];
  g.fillStyle(0xffe08a, 1);
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const at = i % 2 === 0 ? r * 0.84 : r * 0.5;
    const point = { x: x + at * Math.cos(a), y: y + at * Math.sin(a) };
    points.push(point);
    if (i % 2 === 0) g.fillCircle(point.x, point.y, r * 0.16);
  }
  g.fillPoints(points as Phaser.Math.Vector2[], true);
  g.fillStyle(0xffffff, 0.7).fillCircle(x - r * 0.16, y - r * 0.18, r * 0.17);
}

/** A generic friendly scientist with round glasses: not a likeness of anyone. */
const paintScientist: StillPaint = (g) => {
  drawCastGlyph(g, 0, 0, DRAWN_R, { body: 0x7fd0c4, eyes: 2 });
  const eyeX = DRAWN_R * 0.31;
  const eyeY = -DRAWN_R * 0.2;
  g.lineStyle(1.8, 0x10163a, 1);
  g.strokeCircle(-eyeX, eyeY, DRAWN_R * 0.29);
  g.strokeCircle(eyeX, eyeY, DRAWN_R * 0.29);
  g.fillStyle(0x10163a, 1).fillRect(-2, eyeY - 1, 4, 2);
};

const FRIENDS: Record<FriendName, FriendPicture> = {
  'girl-tachyon': orb(CAST_GLYPHS.tera),
  'harry-and-helen': {
    box: { x: -36, y: -22, width: 72, height: 44 },
    ring: 35,
    paint: grown((g) => {
      drawCastGlyph(g, -9.5, 0, 13, CAST_GLYPHS.harry);
      drawCastGlyph(g, 9.5, 0, 13, CAST_GLYPHS.helen);
    }),
  },
  garry: orb(CAST_GLYPHS.garry),
  'garry-green': orb(CAST_GLYPHS['garry-green']),
  earth: { box: around(FRIEND_R + 2), ring: RING_R, paint: grown(paintEarth) },
  molly: {
    box: { x: -32, y: -28, width: 64, height: 62 },
    ring: WIDEST_RING_R,
    paint: (g) => drawCastGlyph(g, 0, MOLLY_DOWN, FRIEND_R, CAST_GLYPHS.molly),
  },
  scientist: { box: around(FRIEND_R + 2), ring: RING_R, paint: grown(paintScientist) },
  ingrid: orb(CAST_GLYPHS.ingrid),
  stars: {
    box: around(FRIEND_R + 8),
    ring: 36,
    paint: grown((g) => {
      paintStarShape(g, -2, -6, 16);
      paintStarShape(g, -10, 9, 9);
      paintStarShape(g, 9, 8, 11);
    }),
  },
};

/** Draft for owner: the opening prompt and one live line per tug (README ~:222-224). Each is 25 words or fewer. */
export const TUG_PROMPT =
  'Tug the string twice. Press Space or Enter, or tap, to pull it toward the centre.';
export const TUG_LINES: readonly string[] = [
  'You tug the string toward the centre. Far away, someone feels it.',
  'You tug again, and the answer comes back at once! Now follow the string.',
];
export const TUG_COUNT = TUG_LINES.length;
/** The string waits this long (game time) after the last tug, so its line can be read. */
const TUG_READ_MS = 5000;
const TUG_SHAKE_MS = 400;
const TUG_SHAKE_PX = 14;
export const TUG_SKIP_LABEL = 'Skip the tugs';
/** The button's visible words while it sits beside the text (see squeezeBlock). */
const TUG_SKIP_SHORT = 'Skip';

/** Height of the string at x. Pure of frame count; amplitude is 0 under reduced motion. */
export function stringY(
  x: number,
  timeMs: number,
  reduced: boolean,
  midY = MID_Y,
  sway = SWAY_PX,
): number {
  if (reduced) return midY;
  return midY + sway * Math.sin(x / 160 + timeMs / 2500);
}

/**
 * Ch12 follow-the-string v0 (2D). Tachyon glides along a glowing string; steering up or down
 * (arrow keys or dragging) keeps it close. Drifting off only slows it, so it always ends in win().
 */
export class StringGame extends MiniGameScene {
  private beads: MemoryBead[] = [];
  private positions: number[] = [];
  private state: StringState = STRING_START;
  private elapsed = 0;
  private reachedCount = 0;
  private pointerY: number | null = null;
  /** The height he is kept at under a pointer held away from the string. */
  private heldY: number | null = null;
  /** Where that pointer was when last judged away: until it moves it stays away. */
  private awayY: number | null = null;
  private ended = false;
  private tugs = 0;
  private tugFx = { k: 0 };
  /** What is left of TUG_READ_MS. Tachyon can be steered meanwhile, but does not glide. */
  private readMs = 0;
  /** A bead's line that waits for the last tug line to be read. */
  private heldLine: string | null = null;
  private readonly tugKeys: string[] = ['SPACE', 'ENTER'];
  private gfx: Phaser.GameObjects.Graphics | null = null;
  /** A friend's picture for each bead. */
  private friends: { image: Phaser.GameObjects.Image; ring: number }[] = [];
  private tachyon: Phaser.GameObjects.Image | null = null;
  /** The lowest edge of the mission line and the buttons (game px): friends rise no higher. */
  private roofY = 0;
  /** The canvas's CSS px per game px, as last measured. */
  private cssPx = 1;
  /** Where the mission line ends (game px), as last measured. */
  private missionEnd = 0;
  /** The radius of a friend on the string: smaller where the string is squeezed. */
  private smallR = FRIEND_SMALL_R;
  private msg: HTMLElement | null = null;
  private gameArea: HTMLElement | null = null;
  private count: HTMLElement | null = null;
  /** Holds the block's text; it scrolls when the block would cover the string (large text). */
  private textBox: HTMLElement | null = null;
  private boxCss = '';
  private boxTabStop = false;
  private blockPad = BLOCK_PAD_PX;
  /** How much of the block's top padding is taken off to clear the mission words. */
  private topTrim = 0;
  /** The overlay size and font at which the block is squeezed, or '' when it is not. */
  private squeezedFor = '';
  /** Holds the game's own place for the sound caption; part of the overlay, so it goes with it. */
  private captionStyle: HTMLStyleElement | null = null;
  private skipBtn: HTMLButtonElement | null = null;
  private skipText: HTMLElement | null = null;
  private readonly keys = { up: false, down: false };
  /** html[data-high-contrast="true"], read at create and on each change. */
  private highContrast = false;
  /** The 3D string behind the game, once loaded. The 2D string stays the playfield. */
  private stage: StringStage | null = null;
  /** Bumped by every mount and teardown, so a load from an earlier run mounts nothing. */
  private stageRun = 0;
  /** For the 3D string only: real tugs plus reached beads (a skipped opening adds none). */
  private stageTugs = 0;
  private msSinceTug = 0;
  /** The 2D string's midline and sway. A tall text block (large text) raises and flattens it. */
  private midY = MID_Y;
  private sway = SWAY_PX;
  /** The highest the text block has reached in this view, so the string and Tachyon do not bob. */
  private blockTop = H;
  /**
   * The same since the tugs ended, so without the Skip button. Only Tachyon's downward limit uses
   * it: moving the string too would be a jump. Null until measured.
   */
  private glideTop: number | null = null;
  /** The 2D string's ends. They stop short of a button that reaches down to the string. */
  private startX = X0;
  private endX = X1;
  /** The progress bar's ends. They stop short of a button that reaches over it. */
  private barStart = X0;
  private barEnd = X1;
  private view = '';

  constructor() {
    super(STRING_SCENE_KEY);
  }

  private difficulty: StringDifficulty = 'normal';

  private get reduced(): boolean {
    return this.miniInit.reducedMotion;
  }

  protected build(): void {
    this.highContrast =
      typeof document !== 'undefined' &&
      document.documentElement?.getAttribute('data-high-contrast') === 'true';
    this.beads = memoryBeads();
    this.positions = beadPositions(this.beads.length);
    this.midY = MID_Y;
    this.sway = SWAY_PX;
    this.resetEnds();
    this.view = '';
    this.roofY = 0;
    this.cssPx = 1;
    this.missionEnd = 0;
    this.smallR = FRIEND_SMALL_R;
    this.gfx = this.add.graphics();
    this.paintCast();
    this.buildDom();
    this.bindInput();
    this.mountStage();
    this.resetAttempt();
    // The pictures start at (0, 0): put them on the string before the first frame.
    this.draw();
  }

  /** The friends and Tachyon, painted once; Tachyon is made last, so he passes in front. */
  private paintCast(): void {
    const made = new Map<FriendName, StillArt>();
    this.friends = this.beads.map((bead) => {
      // Only chapter 12 has no friend named, and it has no bead.
      const name = BEAD_FRIENDS[bead.chapterId] ?? 'stars';
      const { box, ring, paint } = FRIENDS[name];
      const first = made.get(name);
      if (first) return { image: first.copy(), ring };
      const art = stillArt(this, `string-${name}`, box, paint);
      made.set(name, art);
      return { image: art.image, ring };
    });
    this.tachyon = stillArt(this, 'string-tachyon', around(TACHYON_PX + 2), (g) => {
      g.fillStyle(TACHYON_RIM, 1).fillCircle(0, 0, TACHYON_PX);
      drawCastGlyph(g, 0, 0, FRIEND_R, CAST_GLYPHS.tachyon);
    }).image;
  }

  private mountStage(): void {
    const run = ++this.stageRun;
    // ThreeHost disposes the stage on shutdown; here we only let go of it.
    this.onTeardown(() => {
      this.stageRun += 1;
      this.stage = null;
    });
    void mountStringStage({
      game: this.game,
      events: this.events,
      reducedMotion: this.reduced,
      isCurrent: () => this.stageRun === run,
    }).then((stage) => {
      if (!stage || this.stageRun !== run) return;
      this.stage = stage;
      // The setting and the game may both have moved on while it loaded.
      stage.setReducedMotion(this.reduced);
      this.sendStage();
    });
  }

  private sendStage(): void {
    this.stage?.setState({
      progress: this.state.progress,
      tugs: this.stageTugs,
      msSinceTug: this.msSinceTug,
      reachedCount: this.reachedCount,
    });
  }

  /** A player tug or a reached bead: the 3D string starts ringing again. */
  private restartTug(): void {
    this.stageTugs += 1;
    this.msSinceTug = 0;
  }

  protected override playFocus(): HTMLElement | null {
    return this.gameArea;
  }

  protected resetAttempt(): void {
    // Space tugs: keep focus off the Hint button, which a browser would click on Space release.
    this.playFocus()?.focus();
    this.difficulty = this.miniInit.difficulty === 'gentle' ? 'gentle' : 'normal';
    this.state = STRING_START;
    this.elapsed = 0;
    this.reachedCount = 0;
    this.ended = false;
    this.pointerY = this.heldY = this.awayY = null;
    this.tugs = 0;
    this.readMs = 0;
    this.heldLine = null;
    this.glideTop = null;
    this.tugFx.k = 0;
    this.tweens.killTweensOf(this.tugFx);
    if (this.skipBtn) this.skipBtn.hidden = false;
    this.showCount();
    this.say(TUG_PROMPT);
    this.stageTugs = 0;
    this.msSinceTug = 0;
    this.sendStage();
  }

  /** True while the player is still doing the opening tugs. */
  private get opening(): boolean {
    return this.tugs < TUG_COUNT;
  }

  /** One tug: a cue, a live line, and a shake (a tween), or a static highlight under reduced motion. */
  private tug(): void {
    if (!this.opening || this.ended || this.isFinished || this.hintOpen) return;
    this.say(TUG_LINES[this.tugs] ?? '');
    this.game.events.emit(SOUND_CUE_EVENT, stringNoteId(this.tugs));
    this.tugs += 1;
    this.restartTug();
    this.sendStage();
    if (!this.reduced) {
      this.tweens.killTweensOf(this.tugFx);
      this.tugFx.k = 1;
      this.tweens.add({ targets: this.tugFx, k: 0, duration: TUG_SHAKE_MS, ease: 'Sine.easeOut' });
    }
    if (!this.opening) this.endOpening(false);
    this.draw();
  }

  /** The S key or the Skip button: nothing to do once the opening is over, or under the hint. */
  private skipTugs(): void {
    if (this.opening && !this.hintOpen) this.endOpening(true);
  }

  /** Leave the opening. Skipping jumps straight to the glide with no cues. */
  private endOpening(skipped: boolean): void {
    this.tugs = TUG_COUNT;
    if (this.skipBtn) this.skipBtn.hidden = true;
    if (skipped) this.say(this.miniInit.spec.howToPlay);
    else {
      this.readMs = TUG_READ_MS;
      this.fitText();
    }
  }

  update(_time: number, deltaMs: number): void {
    if (!this.gfx) return;
    const dt = Math.min(Math.max(0, deltaMs), MAX_STEP_MS);
    // Before the guard below, so the last tug in 3D still dies away after the win.
    this.msSinceTug += dt;
    if (this.ended || this.isFinished) {
      this.sendStage();
      return;
    }
    if (this.hintOpen) {
      // Held, but still drawn, so a tug shake in flight dies away.
      this.sendStage();
      this.draw();
      return;
    }
    this.elapsed += dt;
    if (this.opening) {
      this.sendStage();
      this.draw();
      return;
    }
    const reading = this.readMs > 0;
    this.readMs = Math.max(0, this.readMs - dt);
    const next = stepString(this.state, this.steer(dt), dt, this.difficulty);
    this.state = reading ? { ...next, progress: this.state.progress } : next;

    while (
      this.reachedCount < this.beads.length &&
      this.state.progress >= (this.positions[this.reachedCount] ?? 1)
    ) {
      const bead = this.beads[this.reachedCount];
      const label = beadLabel(this.reachedCount, this.beads);
      const text = bead ? beadText(bead) : '';
      const line = label && bead ? `${label}. ${bead.friend ? bead.title : text}` : text;
      // The first bead is at the start: it lights and sounds at once, and only its line waits.
      if (reading) this.heldLine = line;
      else this.say(line);
      this.game.events.emit(SOUND_CUE_EVENT, stringNoteId(this.reachedCount));
      this.reachedCount += 1;
      this.showCount();
      this.restartTug();
    }
    if (this.readMs === 0 && this.heldLine !== null) {
      this.say(this.heldLine);
      this.heldLine = null;
    }
    this.sendStage();
    this.draw();

    if (isStringEnd(this.state)) {
      this.ended = true;
      winSparkle(this, this.tachyonX(), this.tachyonDrawnY(), this.reduced);
      this.win();
    }
  }

  protected override releaseHeldInput(): void {
    this.keys.up = this.keys.down = false;
    // A pointer that comes up while blurred sends no pointerup: drop the drag too.
    this.pointerY = null;
  }

  /**
   * -1 down, 1 up, 0 none. Keys win while held, otherwise the pointer. On the string, on him at
   * rest, or between the two, it brings him home and no further. Anywhere else it takes him to
   * within the dead zone and keeps him at that height, with no drift home, as the string sways.
   * The sway alone, coming near a pointer that has not moved, does not bring him home again.
   */
  private steer(dtMs: number): number {
    const key = (this.keys.up ? 1 : 0) - (this.keys.down ? 1 : 0);
    if (key !== 0 || this.pointerY === null) {
      this.heldY = this.awayY = null;
      return key;
    }
    const string = this.stringAt(this.tachyonX());
    const rest = this.tachyonRestY();
    // Only as much of a full step as he needs, so that he lands there and does not overshoot.
    const step = (STRING_TUNING[this.difficulty].steerPerSecond * dtMs) / 1000;
    const home =
      this.pointerY !== this.awayY &&
      this.pointerY > Math.min(string, rest) - STEER_DEAD_PX &&
      this.pointerY < Math.max(string, rest) + STEER_DEAD_PX;
    if (home) {
      // Having been home, a pointer put back where it was held away is judged afresh.
      this.heldY = this.awayY = null;
      // By offset, not by his picture's height: where he moves little it is all near home.
      return -this.state.offset / step || 0;
    }
    this.awayY = this.pointerY;
    this.heldY = Math.max(
      this.pointerY - STEER_DEAD_PX,
      Math.min(this.pointerY + STEER_DEAD_PX, this.heldY ?? this.tachyonDrawnY()),
    );
    return (this.offsetFor(this.heldY) - this.state.offset) / step || HOLD_STEER;
  }

  private tachyonX(): number {
    return this.alongX(this.state.progress);
  }

  /** Game x a fraction `p` of the way along the string. */
  private alongX(p: number): number {
    return this.startX + (this.endX - this.startX) * p;
  }

  /** How far full steering takes the judged height from the string. */
  private steerRange(up: boolean): number {
    // Less room under a raised string (keep Tachyon on screen) or above the text block.
    const floor = this.glideTop ?? this.blockTop;
    const room = up ? this.midY - this.sway : floor - this.stringAt(this.tachyonX());
    return Math.max(0, Math.min(STEER_RANGE_PX, room - STEER_EDGE_PX));
  }

  /** The lowest his picture reaches: the top of the text block, without Skip once it has gone. */
  private tachyonFloor(): number {
    return this.glideTop ?? this.blockTop;
  }

  /** His drawn radius: smaller where the mission line and the block leave too little room. */
  private tachyonRadius(): number {
    const travel = MIN_TRAVEL_CSS_PX / this.cssPx;
    // Between the two, with room to be seen to steer down.
    const room = this.tachyonFloor() - this.missionEnd - travel;
    // And up, under the mission line, at the cost of some size. Rounded: it divides inexactly.
    const under = Math.max(TACHYON_UNDER_R, Math.round((room - travel) * 500) / 1000);
    return Math.max(FRIEND_MIN_R, Math.min(TACHYON_PX, room / 2, under));
  }

  /**
   * Where he is drawn with no steering: the top of his ring touches the string, or he rides higher
   * on it where the text block leaves too little room.
   */
  private tachyonRestY(): number {
    const r = this.tachyonRadius();
    // Room below him to be seen to steer down.
    const lowest = this.tachyonFloor() - r - MIN_TRAVEL_CSS_PX / this.cssPx;
    return Math.max(r, Math.min(this.stringAt(this.tachyonX()) + r, lowest));
  }

  /**
   * Where full Up or Down takes his picture: always far enough from rest to be seen, and short of
   * the mission line where that leaves room.
   */
  private fullSteerY(up: boolean): number {
    const y = this.stringAt(this.tachyonX());
    const r = this.tachyonRadius();
    // His picture is wider than the judged point: it stays on screen and off the block.
    const lowest = this.tachyonFloor() - r;
    const travel = MIN_TRAVEL_CSS_PX / this.cssPx;
    const rest = this.tachyonRestY();
    const full = y + (up ? -1 : 1) * this.steerRange(up);
    return up
      ? Math.max(r, Math.min(Math.max(full, this.missionEnd + r), rest - travel))
      : Math.min(lowest, Math.max(full, rest + travel));
  }

  /**
   * Where Tachyon is drawn. Steering takes him from his resting height towards the judged height.
   * The pointer is compared with this height.
   */
  private tachyonDrawnY(): number {
    const rest = this.tachyonRestY();
    const { offset } = this.state;
    return rest + Math.abs(offset) * (this.fullSteerY(offset > 0) - rest);
  }

  /** The offset that draws him nearest to height `y`: tachyonDrawnY() backwards. */
  private offsetFor(y: number): number {
    const rest = this.tachyonRestY();
    const up = y < rest;
    const span = this.fullSteerY(up) - rest;
    const far = span === 0 ? 0 : Math.max(0, Math.min(1, (y - rest) / span));
    return up ? far : -far;
  }

  private stringAt(x: number): number {
    return stringY(x, this.elapsed, this.reduced, this.midY, this.sway);
  }

  /** String height at x with the tug shake added. */
  private bend(x: number, shake: number): number {
    return this.stringAt(x) + shake * Math.sin(x / 40 + this.elapsed / 40);
  }

  private draw(): void {
    const g = this.gfx;
    if (!g) return;
    g.clear();
    // Glowing string: a wide dim line under a thin bright one. Steady, no flashing.
    // A tug shakes it (a tween value); under reduced motion it only gets a static highlight,
    // from the first tug until the glide starts. A skipped opening has no hold, so no light.
    const shake = this.reduced ? 0 : this.tugFx.k * TUG_SHAKE_PX;
    const lit = this.reduced && this.tugs > 0 && (this.opening || this.readMs > 0);
    const hc = this.highContrast;
    for (const [width, alpha] of [
      [10, 0.25],
      [3, 0.9],
    ] as const) {
      const bright = width === 3 && hc;
      g.lineStyle(lit ? width + 4 : width, lit || bright ? 0xffffff : 0x88ddff, bright ? 1 : alpha);
      g.beginPath();
      g.moveTo(this.startX, this.bend(this.startX, shake));
      for (let x = this.startX + 20; x < this.endX; x += 20) g.lineTo(x, this.bend(x, shake));
      g.lineTo(this.endX, this.bend(this.endX, shake));
      g.strokePath();
    }
    const rise = this.rise();
    this.positions.forEach((p, i) => {
      const friend = this.friends[i];
      if (!friend) return;
      const x = this.alongX(p);
      this.drawFriend(g, friend, x, this.stringAt(x), i < this.reachedCount, rise);
    });
    this.tachyon
      ?.setPosition(this.tachyonX(), this.tachyonDrawnY())
      .setScale(this.tachyonRadius() / TACHYON_PX);
    // High contrast: a black empty track with a 2 px white outline, so the mint fill stands out.
    g.fillStyle(hc ? 0x000000 : 0xffffff, hc ? 1 : 0.2);
    const length = this.barEnd - this.barStart;
    g.fillRect(this.barStart, BAR_Y, length, BAR_H);
    if (hc) {
      g.lineStyle(2, 0xffffff, 1);
      g.strokeRect(this.barStart, BAR_Y, length, BAR_H);
    }
    g.fillStyle(0x66ffcc, 1);
    g.fillRect(this.barStart, BAR_Y, length * this.state.progress, BAR_H);
  }

  /** 0 to 1: how much of the full rise fits under the mission line and the buttons. */
  private rise(): number {
    const room = this.midY - this.sway - friendReach(this.cssPx, this.smallR) - this.roofY;
    return Math.max(0, Math.min(1, room / liftRoom(this.cssPx, this.smallR)));
  }

  /**
   * A friend waits small on the string. Once reached it grows, gets a white ring and rises off
   * the string over a lit bead, so it differs by size, shape and place, not only by colour.
   * With no room for all of that rise, the lit bead sits on the ring instead.
   * In high contrast a waiting friend has a thin white outline, so it stands out too.
   */
  private drawFriend(
    g: Phaser.GameObjects.Graphics,
    friend: { image: Phaser.GameObjects.Image; ring: number },
    x: number,
    y: number,
    reached: boolean,
    rise: number,
  ): void {
    const css = this.cssPx;
    const small = this.smallR;
    const r = reached ? small + (FRIEND_R - small) * rise : small;
    const scale = r / FRIEND_R;
    const lift = reached ? liftFor(friend.ring, css) * rise : 0;
    friend.image.setPosition(x, y - lift).setScale(scale);
    if (!reached) {
      if (!this.highContrast) return;
      // Just outside the picture, which covers the graphics. The reached ring is thicker and wider.
      g.lineStyle(2, 0xffffff, 1);
      g.strokeCircle(x, y, friend.ring * scale - 1);
      return;
    }
    const ring = ringRadius(friend.ring, scale, css);
    g.lineStyle(ringWidth(css), 0xffffff, 1);
    g.strokeCircle(x, y - lift, ring);
    const bead = beadRadius(css);
    let beadX = x;
    let beadY = y;
    if (rise >= 1) {
      // A thread down to the lit bead it left on the string.
      g.lineBetween(x, y - lift + ring, x, y);
    } else {
      // Up and to the right, across the ring and clear of the picture, with a dark edge so
      // that it is not lost on the white.
      const out = (ring - ringWidth(css) / 2 + bead) * Math.SQRT1_2;
      beadX = x + out;
      beadY = y - lift - out;
      g.fillStyle(0x10163a, 1);
      g.fillCircle(beadX, beadY, bead + ringGap(css));
    }
    g.fillStyle(0xffee88, 1);
    g.fillCircle(beadX, beadY, bead);
  }

  private bindInput(): void {
    const down = (p: Phaser.Input.Pointer): void => {
      this.pointerY = p.worldY;
      this.heldY = this.awayY = null;
      // Phaser keeps a canvas tap from moving focus: give the keys back to the game.
      if (this.textBox && document.activeElement === this.textBox) this.gameArea?.focus();
    };
    const up = (): void => {
      this.pointerY = null;
    };
    const move = (p: Phaser.Input.Pointer): void => {
      if (this.pointerY !== null) this.pointerY = p.worldY;
    };
    const tapTug = (): void => this.tug();
    this.input.on('pointerdown', tapTug);
    this.input.on('pointerdown', down);
    this.input.on('pointermove', move);
    this.input.on('pointerup', up);
    this.input.on('pointerupoutside', up);

    const kb = this.input.keyboard;
    const handlers: [string, (e?: KeyboardEvent) => void][] = [];
    // Arrows, Space and Enter on the focused text box are the browser's, to scroll it.
    const onText = (e?: KeyboardEvent): boolean => !!e?.target && e.target === this.textBox;
    for (const [name, k] of [
      ['UP', 'up'],
      ['DOWN', 'down'],
    ] as const) {
      const on = (e?: KeyboardEvent): void => {
        if (!onText(e)) this.keys[k] = true;
      };
      const off = (): void => {
        this.keys[k] = false;
      };
      kb?.on(`keydown-${name}`, on);
      kb?.on(`keyup-${name}`, off);
      handlers.push([`keydown-${name}`, on], [`keyup-${name}`, off]);
    }
    // Ignore held keys, and keys aimed at the Skip button or a text field.
    const usable = (e?: KeyboardEvent): boolean => {
      if (e?.repeat) return false;
      const tag = (e?.target as { tagName?: string } | null | undefined)?.tagName?.toUpperCase();
      return tag !== 'BUTTON' && tag !== 'INPUT' && tag !== 'TEXTAREA';
    };
    const skipKey = (e?: KeyboardEvent): void => {
      if (usable(e)) this.skipTugs();
    };
    const tugKey = (e?: KeyboardEvent): void => {
      if (usable(e) && !onText(e)) this.tug();
    };
    for (const name of this.tugKeys) {
      kb?.on(`keydown-${name}`, tugKey);
      handlers.push([`keydown-${name}`, tugKey]);
    }
    kb?.on('keydown-S', skipKey);
    handlers.push(['keydown-S', skipKey]);
    this.onTeardown(() => {
      this.input.off('pointerdown', tapTug);
      this.input.off('pointerdown', down);
      this.input.off('pointermove', move);
      this.input.off('pointerup', up);
      this.input.off('pointerupoutside', up);
      for (const [ev, fn] of handlers) kb?.off(ev, fn);
      this.keys.up = this.keys.down = false;
      if (this.gfx?.scene) this.gfx.destroy();
      this.gfx = null;
      // The pictures take themselves away (stillArt).
      this.friends = [];
      this.tachyon = null;
      this.msg = null;
      this.gameArea = null;
      this.count = null;
      this.textBox = null;
      this.skipBtn = null;
      this.skipText = null;
      this.captionStyle = null;
      this.tweens.killTweensOf(this.tugFx);
    });
  }

  /** Readable text is DOM text (screen readers, zoom), not canvas text. */
  private buildDom(): void {
    const root = document.createElement('div');
    root.setAttribute('data-string-ui', '');
    const box = document.createElement('div');
    box.setAttribute('data-string-text', '');
    const intro = introLine(this.miniInit.spec, box);
    if (intro) intro.style.maxWidth = 'none';
    root.style.cssText = `position:absolute;left:0;right:0;bottom:${BLOCK_BOTTOM_PX}px;margin:0 auto;width:${BLOCK_WIDTH};max-width:100%;box-sizing:border-box;padding:${BLOCK_PAD_PX}px 8px;background:${TEXT_BACKING};border-radius:8px;text-align:center;color:#fff;font:${uiFont(1.375)} sans-serif;pointer-events:none;`;
    const count = document.createElement('p');
    count.setAttribute('data-string-count', '');
    count.style.cssText = 'margin:0 auto 4px;';
    const msg = document.createElement('p');
    msg.setAttribute('aria-live', 'polite');
    // width:100%, so a capped (flex) box does not shrink it: fitText() measures its column.
    msg.style.cssText = 'margin:0 auto;width:100%;max-width:max(640px,min(40rem,100%));';
    // The spec's how-to-play line: static text, no aria-live, removed with the overlay.
    const how = document.createElement('p');
    how.setAttribute('data-string-howto', '');
    how.textContent = this.miniInit.spec.howToPlay;
    how.style.cssText = 'margin:0 auto 4px;max-width:max(640px,min(40rem,100%));';
    const skip = document.createElement('button');
    skip.type = 'button';
    // aria-label keeps the accessible name the plain label; the visible "S Skip the tugs" is aria-hidden.
    skip.setAttribute('aria-label', TUG_SKIP_LABEL);
    skip.setAttribute('aria-keyshortcuts', 'S');
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.textContent = stringSkipVisibleLine(TUG_SKIP_LABEL);
    skip.append(visible);
    // The block's font, so the label follows Text size; the tight line height keeps the block low.
    // Never wraps, so its height is the same in both layouts and squeezeBlock cannot flip-flop.
    skip.style.cssText = `pointer-events:auto;margin:${SKIP_MARGIN};min-height:44px;min-width:44px;font:inherit;line-height:1.1;white-space:nowrap;`;
    skip.addEventListener('click', () => this.skipTugs());
    this.skipBtn = skip;
    this.skipText = visible;
    box.append(count, how, msg);
    // The Skip button stays outside the box, so it never scrolls out of reach.
    const captionStyle = document.createElement('style');
    captionStyle.setAttribute('data-string-caption', '');
    this.captionStyle = captionStyle;
    root.append(box, skip, captionStyle);
    this.mountOverlay(root);
    this.msg = msg;
    this.textBox = box;
    this.boxCss = '';
    this.boxTabStop = false;
    this.blockPad = BLOCK_PAD_PX;
    this.topTrim = 0;
    this.squeezedFor = '';
    // A focusable group: the game's keys already work, so focus here changes nothing in play.
    root.setAttribute('tabindex', '0');
    root.setAttribute('role', 'group');
    root.setAttribute(
      'aria-label',
      'String game. Press Space or Enter twice to tug the string, then hold the up or down arrow, or drag, to steer. S skips the tugs.',
    );
    root.focus();
    this.gameArea = root;
    this.count = count;
    this.watchText(root);
  }

  /** Text size, zoom, window and message changes all move the top of the text block. */
  private watchText(root: HTMLElement): void {
    let frame: number | null = null;
    const run = (): void => {
      frame = null;
      this.placeString();
      this.draw();
    };
    // A frame later: capping the box inside the observer's callback would resize what it watches.
    const later = (): void => {
      if (typeof requestAnimationFrame !== 'function') run();
      else if (frame === null) frame = requestAnimationFrame(run);
    };
    this.game.scale.on('resize', later);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    // The message too: a new Text size changes it while a capped block keeps its height.
    const buttons = root.parentElement ? this.cornerButtons(root.parentElement) : [];
    const link = document.getElementById?.('privacy-link');
    for (const el of [root, root.parentElement, this.msg, this.skipBtn, link, ...buttons])
      if (el) watch?.observe(el);
    this.onTeardown(() => {
      this.game.scale.off('resize', later);
      watch?.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    });
  }

  /**
   * A block too tall to leave the mission line and the string clear is capped: its text scrolls
   * in the box, newest message first. A block that fits is left unstyled.
   */
  private fitText(): void {
    const root = this.gameArea;
    const box = this.textBox;
    const overlay = root?.parentElement;
    if (!root || !box || !overlay?.clientHeight) return;
    const mission = overlay.querySelectorAll<HTMLElement>('[data-mission]')[0];
    const missionEnd = mission ? mission.offsetTop + mission.offsetHeight : 0;
    this.placeCaption(overlay, mission);
    const cssPx = overlay.clientHeight / H;
    this.cssPx = cssPx;
    const buttonsEnd = Math.max(
      0,
      ...this.shownButtons(overlay).map((b) => b.offsetTop + b.offsetHeight),
    );
    // Below the mission line with room for the string, and below Hint and Menu.
    const room =
      overlay.clientHeight -
      BLOCK_BOTTOM_PX -
      Math.max(missionEnd + STRING_ROOM_PX * cssPx, buttonsEnd);
    const link = document.getElementById?.('privacy-link')?.getBoundingClientRect();
    if (this.squeezeBlock(overlay, room, link)) return;
    // All of the block but the box: its padding and, during the tugs, the Skip button.
    const around =
      root.offsetHeight - box.offsetHeight - (this.blockPad - BLOCK_PAD_PX) + this.topTrim;
    const full = around + box.scrollHeight;
    if (!Number.isFinite(full - room)) return;
    // Without the Skip button under it, the text would reach down behind the Privacy link.
    const edge = root.getBoundingClientRect();
    /** The bottom padding that text reaching as far right as `right` needs. */
    const padFor = (right: number): number => {
      if (!link || link.height <= 0 || link.left >= right) return BLOCK_PAD_PX;
      const skipRow = around - 2 * BLOCK_PAD_PX;
      const under = edge.bottom - link.top + LINK_GAP_PX;
      return Math.max(BLOCK_PAD_PX, Math.ceil(under - skipRow));
    };
    // The message's column can end well left of the block. A scrollbar narrows it: add that
    // back, so that capping the box never changes the answer (and so never flips it).
    const lines = this.msg?.getBoundingClientRect().right ?? edge.right;
    const open = padFor(lines + (box.offsetWidth - box.clientWidth || 0));
    const over = full + open - BLOCK_PAD_PX > room;
    // A scrolling box fills the block, so the block's own edge counts.
    const pad = over ? padFor(edge.right) : open;
    if (pad !== this.blockPad) {
      this.blockPad = pad;
      root.style.paddingBottom = `${pad}px`;
    }
    const max = Math.max(
      MIN_BOX_PX,
      Math.floor(room - SCROLL_CLEAR_PX * cssPx - around - (pad - BLOCK_PAD_PX)),
    );
    this.styleBox(
      over
        ? `display:flex;flex-direction:column;max-height:${max}px;overflow-y:auto;position:relative;pointer-events:auto;`
        : '',
    );
    this.trimTop(root, missionEnd);
  }

  /**
   * Where the block starts a few px too high for Tachyon to steer both ways without covering the
   * mission words (480x270), its top padding goes: the backing starts that much lower and the
   * text, standing on the bottom edge, stays put. Only after the tugs: he cannot be steered
   * during them, and trimming then would move the friends for the whole game at 480x270 with
   * the largest text.
   */
  private trimTop(root: HTMLElement, missionEnd: number): void {
    const need = 2 * (TACHYON_UNDER_R * this.cssPx + MIN_TRAVEL_CSS_PX);
    const short = Math.ceil(missionEnd + need - (root.offsetTop - this.topTrim));
    // Only where the padding is enough: elsewhere trimming would move things for nothing.
    const trim = !this.opening && short > 0 && short <= BLOCK_PAD_PX ? short : 0;
    if (trim === this.topTrim) return;
    this.topTrim = trim;
    root.style.paddingTop = `${BLOCK_PAD_PX - trim}px`;
  }

  /**
   * Keeps the sound caption off the two faces in a narrow stage, and off the progress bar in a
   * tall one. Where the bar reaches under the caption's own place, the caption goes just below
   * the bar if one line fits above the mission line (large text, which starts that line lower),
   * and below the mission line if not. Written only when it changes.
   */
  private placeCaption(overlay: HTMLElement, mission: HTMLElement | undefined): void {
    const style = this.captionStyle!;
    const page = document.documentElement;
    const rem =
      (page && typeof getComputedStyle === 'function'
        ? parseFloat(getComputedStyle(page).fontSize)
        : 0) || 16;
    const barEnd = ((BAR_Y + BAR_H) * overlay.clientHeight) / H;
    let css = '';
    if (overlay.clientWidth < FACES_BESIDE_CAPTION_PX) css = BESIDE_FACES_CAPTION_CSS;
    else if (barEnd > CAPTION_TOP_REM * rem) {
      // One line of it: uiFont(1) at the scale the UI layer takes from the stage's width.
      const font = rem * computeUiScale(overlay.clientWidth);
      const height = font * CAPTION_LINE + 2 * CAPTION_PAD_REM * rem;
      let top = Math.ceil(barEnd) + CAPTION_GAP_PX;
      if (mission && top + height > mission.offsetTop) {
        const missionEnd = mission.offsetTop + mission.offsetHeight;
        top = Math.ceil(Math.max(missionEnd, barEnd)) + CAPTION_GAP_PX;
      }
      css = `.ui-root > .sound-caption{top:${top}px !important}`;
    }
    if (style.textContent !== css) style.textContent = css;
  }

  /**
   * Where even the smallest block would reach up over the string (a tiny window with the largest
   * text), the one-line box and the Skip button, with fewer words, sit side by side, left of the
   * Privacy link and closer to the bottom. Returns whether they do; otherwise it takes those
   * styles off again.
   */
  private squeezeBlock(overlay: HTMLElement, room: number, link: DOMRect | undefined): boolean {
    const root = this.gameArea!;
    const skip = this.skipBtn!;
    const frame = overlay.getBoundingClientRect();
    const right = frame.left + overlay.clientWidth;
    const bottom = frame.top + overlay.clientHeight;
    const onLink = !!link && link.height > 0 && link.left < right && link.top < bottom;
    // The smallest the block can be laid out the usual way.
    const under = onLink ? bottom - BLOCK_BOTTOM_PX - link.top + LINK_GAP_PX : 0;
    const skipRow = skip.hidden ? 0 : skip.offsetHeight + SKIP_MARGIN_PX;
    const least = MIN_BOX_PX + Math.max(2 * BLOCK_PAD_PX + skipRow, BLOCK_PAD_PX + under);
    const font = typeof getComputedStyle === 'function' ? getComputedStyle(root).fontSize : '';
    const size = `${overlay.clientWidth}x${overlay.clientHeight} ${font}`;
    // Skip going after the tugs does not end it: the string would move just as the glide starts.
    // It stays until the size or font changes, or a retry brings Skip back and it is measured afresh.
    const squeeze = least > room || (skip.hidden && this.squeezedFor === size);
    if (!squeeze && !this.squeezedFor) return false;
    this.squeezedFor = squeeze ? size : '';
    const inset = `${RING_PX}px`;
    const pad = squeeze ? SQUEEZE_PAD_PX : BLOCK_PAD_PX;
    Object.assign(root.style, {
      left: squeeze ? inset : '0px',
      right: squeeze ? (onLink ? `${right - link.left + RING_PX}px` : inset) : '0px',
      bottom: squeeze ? inset : `${BLOCK_BOTTOM_PX}px`,
      margin: squeeze ? '0px' : '0px auto',
      width: squeeze ? 'auto' : BLOCK_WIDTH,
      display: squeeze ? 'flex' : '',
      flexWrap: squeeze ? 'wrap' : '',
      justifyContent: squeeze ? 'center' : '',
      alignItems: squeeze ? 'center' : '',
      gap: squeeze ? `${LINK_GAP_PX}px` : '',
      paddingTop: `${pad}px`,
      paddingBottom: `${pad}px`,
      paddingLeft: squeeze ? '4px' : '8px',
      paddingRight: squeeze ? '4px' : '8px',
    });
    this.blockPad = pad;
    this.topTrim = 0;
    skip.style.margin = squeeze ? '0px' : SKIP_MARGIN;
    skip.style.flex = squeeze ? 'none' : '';
    // The accessible name stays TUG_SKIP_LABEL.
    this.skipText!.textContent = stringSkipVisibleLine(squeeze ? TUG_SKIP_SHORT : TUG_SKIP_LABEL);
    if (squeeze) {
      this.styleBox(
        `display:flex;flex-direction:column;flex:1 1 0;min-width:${SQUEEZE_BOX_MIN_WIDTH};max-height:${MIN_BOX_PX}px;overflow-y:auto;overflow-wrap:anywhere;position:relative;pointer-events:auto;${SQUEEZE_SCROLLBAR}`,
      );
    }
    return squeeze;
  }

  /** Caps the box (`css`) or lets it be (''). A capped box shows the newest message first. */
  private styleBox(css: string): void {
    const box = this.textBox!;
    const over = css !== '';
    if (css !== this.boxCss) {
      const newlyCapped = over && !this.boxCss;
      this.boxCss = css;
      box.style.cssText = css;
      if (this.msg) this.msg.style.order = over ? '-2' : '';
      if (this.count) this.count.style.order = over ? '-1' : '';
      if (newlyCapped) box.scrollTop = 0;
    }
    this.syncBoxTabStop(over);
  }

  /** A scrolling box is a named tab stop. It never loses that while it has focus. */
  private syncBoxTabStop(over: boolean): void {
    const box = this.textBox;
    if (!box || over === this.boxTabStop || (!over && document.activeElement === box)) return;
    this.boxTabStop = over;
    const attrs = { tabindex: '0', role: 'group', 'aria-label': TEXT_BOX_LABEL };
    for (const [name, value] of Object.entries(attrs)) {
      if (over) box.setAttribute(name, value);
      else box.removeAttribute(name);
    }
  }

  /**
   * Above normal Text size the mission line reaches the 3D characters, so its words get a backing.
   * They move into a span; the line itself is not restyled, so placeString() measures it as before.
   */
  private backMission(mission: HTMLElement): void {
    const size = document.documentElement?.getAttribute('data-text-size');
    const large = !!size && size !== 'normal';
    let words = mission.querySelectorAll<HTMLElement>('[data-mission-words]')[0];
    if (!words) {
      if (!large) return;
      words = document.createElement('span');
      words.setAttribute('data-mission-words', '');
      words.textContent = mission.textContent;
      mission.textContent = '';
      mission.append(words);
    }
    words.style.cssText = large ? MISSION_BACKING : '';
  }

  /**
   * Keeps the 2D string above the text block, below the mission line while there is room, and it
   * and the progress bar clear of the Hint, Keep going and Menu buttons.
   */
  private placeString(): void {
    const root = this.gameArea;
    const overlay = root?.parentElement;
    if (!root || !overlay) return;
    const mission = overlay.querySelectorAll<HTMLElement>('[data-mission]')[0];
    // Before measuring: the backing's side padding can wrap the line.
    if (mission) this.backMission(mission);
    this.fitText();
    // DOM pixels to game pixels: the overlay covers the canvas exactly.
    const scale = H / overlay.clientHeight;
    const top = root.offsetTop * scale;
    if (!Number.isFinite(top)) return;
    const font = typeof getComputedStyle === 'function' ? getComputedStyle(root).fontSize : '';
    const view = `${overlay.clientWidth}x${overlay.clientHeight} ${root.offsetWidth} ${font}`;
    if (view !== this.view) {
      this.view = view;
      this.blockTop = H;
      this.glideTop = null;
      this.roofY = 0;
      this.resetEnds();
    }
    this.blockTop = Math.min(this.blockTop, top);
    if (!this.opening) this.glideTop = Math.min(this.glideTop ?? H, top);
    this.missionEnd = mission ? (mission.offsetTop + mission.offsetHeight) * scale : 0;
    this.smallR = friendSize(this.blockTop - this.missionEnd, this.cssPx);
    const highest = this.missionEnd + friendReach(this.cssPx, this.smallR);
    // Like blockTop, this only moves one way, so the friends do not bob when a button changes.
    this.roofY = Math.max(
      this.roofY,
      this.missionEnd,
      ...this.shownButtons(overlay).map((b) => (b.offsetTop + b.offsetHeight) * scale),
    );
    // Room below the string for him to hang from it and still be seen to steer down.
    const lowest = this.blockTop - 2 * TACHYON_PX - MIN_TRAVEL_CSS_PX / this.cssPx;
    // Short of room, the sway shrinks first; then the midline stops under the mission line.
    this.sway = Math.max(0, Math.min(SWAY_PX, (lowest - highest) / 2));
    this.midY = Math.max(highest, Math.min(MID_Y, lowest - this.sway));
    this.stopShortOfButtons(overlay, scale);
  }

  private resetEnds(): void {
    this.startX = this.barStart = X0;
    this.endX = this.barEnd = X1;
  }

  /** Hint, the Keep going that takes its place at the win, and Menu, wherever they are. */
  private cornerButtons(overlay: HTMLElement): HTMLElement[] {
    const hint = overlay.querySelectorAll<HTMLElement>('[data-hint-button]')[0];
    const keep = overlay.querySelectorAll<HTMLElement>('[data-keep-going]')[0];
    const menu = document.querySelector?.<HTMLElement>(MENU_SELECTOR);
    return [hint, keep, menu].filter((b): b is HTMLElement => !!b);
  }

  private shownButtons(overlay: HTMLElement): HTMLElement[] {
    return this.cornerButtons(overlay).filter((b) => b.offsetWidth > 0);
  }

  /**
   * Moves the ends of the string and the progress bar in, past a button on their side that reaches
   * them. The UI root covers the same box as the overlay, so Menu's offsets compare with Hint's.
   * Like blockTop, the ends only move in until the view changes: a hidden button (after the win) or
   * a shorter message does not send them back out.
   *
   * Keep going is wider than Hint and is not up until the win. The mission line's side padding is
   * the most it and its focus ring can reach in (its max-width comes from the same value), so
   * that room is kept in Hint's corner from the start and nothing moves at the win.
   */
  private stopShortOfButtons(overlay: HTMLElement, scale: number): void {
    const reach = friendReach(this.cssPx, this.smallR);
    const stringTop = this.midY - this.sway - reach;
    const mission = overlay.querySelectorAll<HTMLElement>('[data-mission]')[0];
    const side =
      mission && typeof getComputedStyle === 'function'
        ? (parseFloat(getComputedStyle(mission).paddingLeft) || 0) * scale
        : 0;
    const menu = document.querySelector?.<HTMLElement>(MENU_SELECTOR);
    for (const button of this.shownButtons(overlay)) {
      let left = button.offsetLeft * scale;
      let right = (button.offsetLeft + button.offsetWidth) * scale;
      let top = button.offsetTop * scale;
      let bottom = (button.offsetTop + button.offsetHeight) * scale;
      const onLeft = left + right < W;
      if (button !== menu) {
        const ring = RING_PX * scale;
        top -= ring;
        bottom += ring;
        if (onLeft) right = Math.max(right + ring, side);
        else left = Math.min(left - ring, W - side);
      }
      if (top < BAR_Y + BAR_H && bottom > BAR_Y) {
        if (onLeft) this.barStart = Math.max(this.barStart, right + BUTTON_GAP_PX);
        else this.barEnd = Math.min(this.barEnd, left - BUTTON_GAP_PX);
      }
      if (bottom <= stringTop) continue;
      if (onLeft) this.startX = Math.max(this.startX, right + reach + BUTTON_GAP_PX);
      else this.endX = Math.min(this.endX, left - reach - BUTTON_GAP_PX);
    }
  }

  private showCount(): void {
    if (this.count) this.count.textContent = beadCountText(this.reachedCount, this.beads.length);
  }

  /** The menu pauses the scene, so repaint now. Unlike reduced motion, after the win too. */
  protected override onHighContrastChange(on: boolean): void {
    this.highContrast = on;
    this.draw();
  }

  /** The base class already updated miniInit; redraw now so sway stops or resumes at once. */
  protected override onReducedMotionChange(on: boolean): void {
    this.stage?.setReducedMotion(on);
    if (!this.ended && !this.isFinished) this.draw();
  }

  private say(text: string): void {
    if (this.msg) this.msg.textContent = text;
    // A new message starts in view, even if the player had scrolled to read the rest.
    if (this.textBox) this.textBox.scrollTop = 0;
    this.fitText();
  }
}
