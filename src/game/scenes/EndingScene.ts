import Phaser from 'phaser';
import { resolveEnding } from '../../story/endings';
import type { Ending } from '../../story/endings';
import type { EndingId } from '../../story/types';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { uiRootFor } from '../ui/uiRoot';
import { otherModalOpen } from '../ui/modalOpen';
import { bodyFontStack, displayFontCss } from '../ui/fonts';
import type { EndingsFoundList } from '../ui/EndingsFoundList';
import type { EpilogueCards } from '../ui/EpilogueCards';
import type { JourneyCard } from '../ui/JourneyCard';
import { epilogueCards } from '../../story/epilogueCards';
import type * as THREE from 'three';
import { getThreeHost } from '../../three/ThreeHost';
import { ThreeStage, type ThreeModule } from '../../three/ThreeStage';
import { DIRECTOR_REGISTRY_KEY, NOTICE_DELAY_MS, REDUCED_MOTION_REGISTRY_KEY } from './TitleScene';
import { SceneKey } from './keys';
import { readReducedMotion } from '../reducedMotionRead';

export const ENDING_TEXT = {
  tryAnother: 'Try another ending',
  back: 'Back to title',
  noOther: 'There is no other ending to try yet.',
  journeyReady: 'Your journey card is ready.',
  friend: 'Someone is still searching for Tachyon... One of the other endings will show you who!',
} as const;

let nextFriendId = 0;

const HC = 'html[data-high-contrast="true"]';
/** Side room that keeps the panel clear of Menu (top right) and Privacy (bottom right). */
const CORNER = 'calc(3.5rem * var(--ui-scale, 1) + 2rem)';

/** Room inside the panel's left and right edges, the same for every row whatever its text size. */
const PAD = 'min(calc(2rem * var(--ui-scale, 1)), 3vw)';
const RULE = 'linear-gradient(rgba(127, 156, 240, 0.45), rgba(127, 156, 240, 0.45))';

/**
 * The ending screen's look (T-1966): one panel in the fact card's colours over the lightly dimmed
 * backdrop. The panel is drawn by the rows themselves, which stack with no gap, so the whole window
 * still scrolls. Each row overlaps the 1px of padding under the one before, or hairlines show
 * between them at display scales such as 125%. The found list, epilogue cards and journey card are
 * styled here only as they sit inside it.
 */
export const ENDING_CSS = `
.ending { box-sizing: border-box; padding: 1rem ${CORNER}; scrollbar-color: #7f9cf0 transparent; }
.ending > * { box-sizing: border-box; flex: 0 0 auto; width: min(calc(45rem * var(--ui-scale, 1)), 100%); margin: 0; padding: 0.8em ${PAD} 1px; line-height: 1.45; overflow-wrap: break-word; background: #1b2540; color: #e8eefc; border: solid #7f9cf0; border-width: 0 2px; }
.ending > * + * { margin-top: -1px; }
.ending > div:empty, .ending > [role="status"]:empty { padding-top: 0; }
.ending > h1 { padding-top: 0.7em; border-top-width: 2px; border-radius: 16px 16px 0 0; font-size: 1.7em; line-height: 1.2; color: #ffe9a8; text-wrap: balance; }
.ending > .ending__note { padding-top: 1.6em; color: #c3cae3; font-size: 0.9em; background-image: ${RULE}; background-repeat: no-repeat; background-position: center 0.8em; background-size: calc(100% - 4em) 1px; }
.ending > .ending__friend { color: #ffe9a8; text-wrap: balance; }
.ending > .ending__actions { padding-bottom: 1.2em; border-bottom-width: 2px; border-radius: 0 0 16px 16px; }
.ending .endings-found { margin: 0; }
.ending summary { box-sizing: border-box; padding: 0.6em 0.9em; cursor: pointer; border: 2px solid #7f9cf0; border-radius: 12px; font-weight: bold; }
.ending details ul { display: flex; flex-direction: column; gap: 0.5em; margin: 0.5em 0 0; padding: 0; text-align: left; list-style-type: ""; }
.ending details li { padding: 0.6em 0.9em; border-radius: 12px; background: #131b38; }
.ending details h3 { display: inline; margin: 0 0.6em 0 0; font-size: 1.05em; color: #ffe9a8; }
.ending details li span { display: inline-block; padding: 0 0.6em; border: 2px solid #6b77a3; border-radius: 999px; font-size: 0.8em; }
.ending details li p { margin: 0.4em 0; }
.ending .journey-card { padding: 0.8em 1em; text-align: left; border-radius: 12px; background: #131b38; }
.ending .journey-card h2 { margin: 0 0 0.5em; line-height: 1.2; color: #ffe9a8; text-wrap: balance; }
.ending .journey-card ol { margin: 0 0 0.8em; }
.ending button { padding: 0.5em 1.2em; font-size: 1em; }
@media (max-width: 1023px) { .ending { padding-left: 0.75rem; } }
${HC} .ending { scrollbar-color: #ffffff transparent; }
${HC} .ending > * { background-color: #000000; color: #ffffff; border-color: #ffffff; }
${HC} .ending > .ending__note { background-image: linear-gradient(#ffffff, #ffffff); }
${HC} .ending details li, ${HC} .ending .journey-card { background: #000000; border: 2px solid #ffffff; }
${HC} .ending h1, ${HC} .ending h2, ${HC} .ending h3, ${HC} .ending > .ending__friend, ${HC} .ending summary, ${HC} .ending details li span { color: #ffffff; border-color: #ffffff; }
`;

export interface EndingSceneData {
  readonly ending?: EndingId | null;
  /** Leave for the title. Defaults to the Director's `exitToTitle()`. */
  readonly onBack?: () => void;
  /** Rewind to the fate choice. Defaults to the Director's `tryAnotherEnding()`; false means nothing to try. */
  readonly onTryAnother?: () => boolean;
  /** Endings found so far. Defaults to the Director's save. */
  readonly found?: readonly EndingId[];
  /** Chapters finished, for the journey card. Defaults to the Director's save. */
  readonly completed?: readonly string[];
}

/** What this scene needs from the Director (structural, so it never imports it). */
interface EndingDirector {
  readonly state?: {
    readonly endingsFound?: readonly EndingId[];
    readonly completedChapters?: readonly string[];
  };
  exitToTitle?(): void;
  tryAnotherEnding?(): boolean;
}

export interface EndingDom {
  readonly root: HTMLElement;
  /** The title: focus starts here, so the screen opens where the child is looking. */
  readonly heading: HTMLHeadingElement;
  readonly tryButton: HTMLButtonElement;
  readonly button: HTMLButtonElement;
  /** Where the lazily loaded found list goes. */
  readonly listSlot: HTMLElement;
  /** Where the lazily loaded other-endings cards go, below the found list. */
  readonly cardsSlot: HTMLElement;
  /** Where the lazily loaded journey card goes, after the epilogue cards. */
  readonly journeySlot: HTMLElement;
  /** Polite status line: the journey card notice, or that there is no other ending to try. */
  readonly status: HTMLElement;
}

/**
 * Build the credits-style DOM for one ending (readable text is DOM, not canvas).
 * Static: no animation, so reduced motion needs no special case.
 */
export function buildEndingDom(
  doc: Document,
  ending: Ending,
  onBack: () => void,
  textSize = 'normal',
  onTryAnother: () => void = () => undefined,
  friendHint = false,
): EndingDom {
  const root = doc.createElement('section');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'The ending');
  root.dataset['ending'] = ending.id;
  root.dataset['textSize'] = textSize;
  root.className = 'ending';
  Object.assign(root.style, {
    position: 'absolute',
    inset: '0',
    // Below the Menu button (10): at 10 this full-window screen, added later, covered it.
    zIndex: '9',
    pointerEvents: 'auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'safe center',
    overflowY: 'auto',
    textAlign: 'center',
    color: '#fff',
    // Light, so the 3D backdrop shows round the panel that holds the text.
    background: 'rgba(0, 0, 0, 0.3)',
    fontFamily: bodyFontStack(),
    fontSize: uiFont(1.25),
  });

  const style = doc.createElement('style');
  style.textContent = ENDING_CSS;
  root.appendChild(style);

  const heading = doc.createElement('h1');
  heading.textContent = ending.title;
  // Focusable by script only: not a Tab stop, and no ring around a title nobody can press.
  heading.tabIndex = -1;
  heading.style.outline = 'none';
  heading.style.fontFamily = displayFontCss();
  root.appendChild(heading);

  for (const line of ending.lines) {
    const p = doc.createElement('p');
    p.textContent = line;
    root.appendChild(p);
  }

  const note = doc.createElement('p');
  note.textContent = `${ending.tag === 'what-if' ? 'What-if: ' : ''}${ending.note}`;
  note.className = 'ending__note';
  root.appendChild(note);

  const listSlot = doc.createElement('div');
  root.appendChild(listSlot);

  const cardsSlot = doc.createElement('div');
  root.appendChild(cardsSlot);

  const journeySlot = doc.createElement('div');
  root.appendChild(journeySlot);

  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  root.appendChild(status);

  let friendId: string | undefined;
  if (friendHint) {
    const friend = doc.createElement('p');
    friendId = friend.id = `ending-friend-${++nextFriendId}`;
    friend.textContent = ENDING_TEXT.friend;
    friend.className = 'ending__friend';
    root.appendChild(friend);
  }

  const actions = doc.createElement('div');
  actions.className = 'ending__actions';
  actions.style.display = 'flex';
  actions.style.flexWrap = 'wrap';
  actions.style.justifyContent = 'center';
  actions.style.gap = '1rem';
  const mk = (label: string, onClick: () => void): HTMLButtonElement => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.style.minWidth = HIT_CSS;
    b.style.minHeight = HIT_CSS;
    b.textContent = label;
    b.addEventListener('click', onClick);
    actions.appendChild(b);
    return b;
  };
  const tryButton = mk(ENDING_TEXT.tryAnother, onTryAnother);
  const button = mk(ENDING_TEXT.back, onBack);
  // Tabbing here, or closing the journey card, reads the friend line with the button.
  if (friendId) tryButton.setAttribute('aria-describedby', friendId);
  root.appendChild(actions);

  return { root, heading, tryButton, button, listSlot, cardsSlot, journeySlot, status };
}

/** The backdrop modules, loaded on demand so the startup chunk stays small. */
export const loadEndingBackdropKit = () =>
  Promise.all([
    import('../../three/stages/backdrops'),
    import('../../three/stages/endingBackdrops'),
  ]);
export type EndingBackdropKit = Awaited<ReturnType<typeof loadEndingBackdropKit>>;

/**
 * The ending's backdrop (T-0713 poses) on the shared back canvas. Everything it makes is
 * adopted by the stage, so `dispose()` frees it. Motion is a function of the time spent moving,
 * so reduced motion holds the backdrop where it is and switching it off carries on from there.
 */
export class EndingBackdropStage extends ThreeStage {
  readonly camera: THREE.PerspectiveCamera;
  private readonly group: THREE.Object3D;
  private readonly look: ReturnType<EndingBackdropKit[1]['endingBackdrop']>;
  private movingMs = 0;
  /** The previous update, and whether the backdrop was free to move then. */
  private last?: { readonly ms: number; readonly moving: boolean };
  reducedMotion: boolean;

  constructor(three: ThreeModule, kit: EndingBackdropKit, endingId: string, reducedMotion = false) {
    super(three);
    this.reducedMotion = reducedMotion;
    this.look = kit[1].endingBackdrop(endingId);
    this.camera = new three.PerspectiveCamera(40, 16 / 9, 0.1, 200);
    this.camera.position.z = 8;
    this.group = kit[0].buildBackdrop(three, this.look.id);
    this.scene.add(this.group);
    this.group.traverse((node) => {
      const m = node as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
      for (const r of [m.geometry, m.material, m.material?.map]) if (r) this.own(r);
    });
  }

  override update(timeMs: number): void {
    const moving = !this.reducedMotion;
    // Count an interval only if motion was on at both ends: the one in which the setting changed
    // can be long (no updates while the canvas is covered), and counting it would jump.
    if (moving && this.last?.moving) this.movingMs += timeMs - this.last.ms;
    this.last = { ms: timeMs, moving };
    // Never the reduced pose: that is the opening one. With the setting on from the start no
    // time is counted, so this is the opening pose anyway.
    const pose = this.look.pose(this.movingMs / 1000);
    this.group.scale.setScalar(pose.scale);
    this.group.traverse((node) => {
      // Backdrop materials are single (never arrays); the first opacity seen is the base.
      const m = (node as THREE.Mesh).material as THREE.Material | undefined;
      if (m) m.opacity = ((m.userData.base as number | undefined) ??= m.opacity) * pose.brightness;
    });
  }
}

/** Shows the ending, the endings found so far, and the way on: try another or back to the title. */
export class EndingScene extends Phaser.Scene {
  private dom?: EndingDom;
  private onBack?: () => void;
  private onTry?: () => void;
  private list?: EndingsFoundList;
  private cards?: EpilogueCards;
  private journey?: JourneyCard;
  private noticeTimer?: Phaser.Time.TimerEvent;
  private runId = 0;
  private stage?: EndingBackdropStage;
  private host?: { unmount(stage: ThreeStage): void };

  constructor() {
    super(SceneKey.Ending);
  }

  create(data: EndingSceneData = {}): void {
    // A restart may skip shutdown: free the previous run first.
    this.teardown();
    const run = ++this.runId;
    const ending = resolveEnding(data.ending);
    const director = (): EndingDirector | undefined =>
      this.registry?.get(DIRECTOR_REGISTRY_KEY) as EndingDirector | undefined;
    let backDone = false;
    let tryDone = false;
    this.onBack = () => {
      if (backDone) return;
      if (data.onBack) data.onBack();
      else {
        const d = director();
        if (d?.exitToTitle) d.exitToTitle();
        else this.scene.start(SceneKey.Title);
      }
      // Only after the call returns: if it throws, Back still works on the next press.
      backDone = true;
    };
    this.onTry = () => {
      if (tryDone) return;
      const ok = data.onTryAnother
        ? data.onTryAnother()
        : (director()?.tryAnotherEnding?.() ?? false);
      if (ok) tryDone = true;
      else if (this.dom) {
        // This is newer than a journey card notice still waiting to be written.
        this.cancelNotice();
        this.dom.status.textContent = ENDING_TEXT.noOther;
      }
    };
    const found = data.found ?? director()?.state?.endingsFound ?? [];
    // Only that ending leads on to the string game and the reunion.
    const friendHint = ending.id !== 'phase-transition' && !found.includes('phase-transition');
    const dom = buildEndingDom(document, ending, this.onBack, 'normal', this.onTry, friendHint);
    this.dom = dom;
    uiRootFor(this.game).el.append(dom.root);
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // off before on: never two listeners, even if a restart skipped shutdown.
    const reg = this.registryEvents();
    reg?.off(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    reg?.on(`changedata-${REDUCED_MOTION_REGISTRY_KEY}`, this.onReducedMotionChanged, this);
    import('../ui/EndingsFoundList')
      .then((m) => {
        if (run !== this.runId) return;
        this.list = new m.EndingsFoundList(dom.listSlot, found);
      })
      .catch(() => {
        // The list is a bonus: without it the buttons still work.
      });
    import('../ui/EpilogueCards')
      .then((m) => {
        if (run !== this.runId) return;
        this.cards = new m.EpilogueCards(dom.cardsSlot, epilogueCards(ending.id, found));
      })
      .catch(() => {
        // The cards are a bonus: without them the screen still works.
      });
    const completed = data.completed ?? director()?.state?.completedChapters ?? [];
    Promise.all([
      import('../../core/journeySummary'),
      import('../../story/chapters'),
      import('../ui/JourneyCard'),
    ])
      .then(([{ journeySummary }, { CHAPTERS }, { JourneyCard }]) => {
        if (run !== this.runId) return;
        const rows = journeySummary(CHAPTERS, completed);
        if (rows.length === 0) return;
        this.journey = new JourneyCard(dom.journeySlot, rows, () => {
          this.cancelNotice();
          this.journey?.destroy();
          this.journey = undefined;
          // A newer message stays.
          if (dom.status.textContent === ENDING_TEXT.journeyReady) dom.status.textContent = '';
          dom.tryButton.focus();
        });
        // No focus on load: the card may be out of sight, and Enter would close it unseen.
        // It may be out of sight, so say that it is ready. On a repeat visit the status line
        // is only just on screen, and a screen reader can miss text that arrives with it.
        this.noticeTimer = this.time.delayedCall(NOTICE_DELAY_MS, () => {
          this.noticeTimer = undefined;
          dom.status.textContent = ENDING_TEXT.journeyReady;
        });
      })
      .catch(() => {
        // The journey card is a bonus: without it the screen still works.
      });
    void this.mountBackdrop(ending.id, run);
    // Leave focus in an open dialog (pause menu, settings); this scene's root is not aria-modal.
    // The title, not a button: the buttons can be far below the window, out of sight.
    if (!otherModalOpen(document)) dom.heading.focus({ preventScroll: true });
  }

  /** The backdrop is a bonus: without WebGL2 (the host throws) or three the DOM screen stands alone. */
  private async mountBackdrop(endingId: string, run: number): Promise<void> {
    let stage: EndingBackdropStage | undefined;
    try {
      const [host, kit] = await Promise.all([getThreeHost(this.game), loadEndingBackdropKit()]);
      if (run !== this.runId) return;
      stage = new EndingBackdropStage(host.three, kit, endingId, readReducedMotion(this.registry));
      host.mountForScene(this.events, stage);
      this.stage = stage;
      this.host = host;
    } catch {
      // Nothing to show; free the stage if it was made but never mounted.
      stage?.dispose();
    }
  }

  /** The registry's emitter (a bare registry stub may lack one). */
  private registryEvents(): Phaser.Events.EventEmitter | undefined {
    return (this.registry as { events?: Phaser.Events.EventEmitter } | undefined)?.events;
  }

  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value !== 'boolean') return;
    if (this.stage) this.stage.reducedMotion = value;
  }

  private cancelNotice(): void {
    this.noticeTimer?.remove();
    this.noticeTimer = undefined;
  }

  private teardown(): void {
    this.runId++;
    this.cancelNotice();
    this.registryEvents()?.off(
      `changedata-${REDUCED_MOTION_REGISTRY_KEY}`,
      this.onReducedMotionChanged,
      this,
    );
    // A restart skips SHUTDOWN, so unmount here (idempotent) rather than wait for the host's hook.
    // Clear the fields first: unmount can throw (ThreeStage.dispose AggregateError) and the DOM cleanup below must still run.
    const { stage, host } = this;
    this.stage = undefined;
    this.host = undefined;
    try {
      if (stage) host?.unmount(stage);
    } catch (err) {
      console.error('EndingScene: backdrop unmount failed', err);
    }
    if (this.dom && this.onTry) this.dom.tryButton.removeEventListener('click', this.onTry);
    if (this.dom && this.onBack) this.dom.button.removeEventListener('click', this.onBack);
    this.list?.destroy();
    this.list = undefined;
    this.cards?.destroy();
    this.cards = undefined;
    this.journey?.destroy();
    this.journey = undefined;
    this.dom?.root.remove();
    this.dom = undefined;
    this.onBack = undefined;
    this.onTry = undefined;
  }
}
