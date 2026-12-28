import { resolveReducedMotion } from '../core/settings';
import type { SaveState, Settings } from '../story/types';
import { SceneKey } from './scenes/keys';
import { applySettings, readOsReducedMotion, watchOsReducedMotion } from './ui/applySettings';
import { mountPauseMenu } from './ui/PauseMenu';
import { REGISTRY_SYNTH } from './audio/connectSynth';
import { findUiRoot } from './ui/uiRoot';
import { factBook } from '../core/factBook';
import { CHAPTERS } from '../story/chapters/index';
import { safeStorage } from '../core/safeStorage';
import type { FactBookPanelHandle } from './ui/FactBookPanel';
import type { SettingsPanelHandle } from './ui/SettingsPanel';
import { REDUCED_MOTION_REGISTRY_KEY } from './reducedMotionRead';

/** Registry keys the scenes already read. */
export const REGISTRY_REDUCED_MOTION = REDUCED_MOTION_REGISTRY_KEY;
export const REGISTRY_MUSIC_ON = 'musicOn';

interface EventSource {
  on(event: string, fn: () => void): unknown;
  off(event: string, fn: () => void): unknown;
}

/** The slice of Phaser.Game the shell uses, so tests can fake it. */
export interface ShellGame {
  events?: EventSource;
  canvas?: { parentElement: HTMLElement | null };
  registry: { set(key: string, value: unknown): unknown; get?(key: string): unknown };
  scene: {
    getScene(key: string): { events: EventSource } | null;
    isActive(key: string): boolean;
  };
}

/** The slice of the Director the shell uses. */
export interface ShellDirector {
  readonly state: { readonly settings: Settings } & Partial<Pick<SaveState, 'chapterId' | 'stepIndex'>> &
    Pick<SaveState, 'completedChapters'>;
  updateSettings(patch: Partial<Settings>, options?: { persist?: boolean }): void;
  onSettingsChange(fn: (s: Settings) => void): () => void;
  pause(): void;
  resume(): void;
  exitToTitle(): void;
  /** Mission text of the running mini-game, or null elsewhere. */
  currentMission(): string | null;
}

export interface ShellOptions {
  doc: Document;
  win: Window;
  game: ShellGame;
  director: ShellDirector;
  /** Overlay root for the Menu button. Defaults to the game's `.ui-root` when it has one. */
  uiRoot?: HTMLElement;
}

/**
 * Opens a panel. One that throws part way returns no handle to close it with, so its overlay in `host`
 * and its key handlers on `doc` are taken back here before the error goes on.
 */
function openOrUndo<T>(doc: Document, host: HTMLElement, open: () => T): T {
  const before = new Set(Array.from(host.children));
  const added: Parameters<Document['removeEventListener']>[] = [];
  const add = doc.addEventListener;
  doc.addEventListener = (...args: Parameters<Document['addEventListener']>): void => {
    added.push(args);
    add.apply(doc, args);
  };
  try {
    return open();
  } catch (error) {
    for (const args of added) doc.removeEventListener(...args);
    for (const el of Array.from(host.children)) if (!before.has(el)) el.remove();
    throw error;
  } finally {
    doc.addEventListener = add;
  }
}

/**
 * Connects settings, the pause menu and the registry once, outside any scene.
 * It never starts or stops scenes; the Director does.
 */
export function createShell({ doc, win, game, director, uiRoot }: ShellOptions): {
  destroy(): void;
} {
  // Modal dialogs stay viewport-centred in the canvas parent; only the Menu button sits on the picture.
  const host = game.canvas?.parentElement ?? doc.body;
  const buttonHost = uiRoot ?? findUiRoot(game);
  let panel: SettingsPanelHandle | null = null;
  let factPanel: FactBookPanelHandle | null = null;
  let settingsSeq = 0; // same guard for the lazy Settings load
  let factSeq = 0; // bumps on close so a late lazy load never opens a stale panel
  let destroyed = false;
  let settingsPending = false;

  const apply = (): void => {
    const settings = director.state.settings;
    const os = readOsReducedMotion(win);
    applySettings(doc.documentElement, settings, os);
    game.registry.set(REGISTRY_REDUCED_MOTION, resolveReducedMotion(settings, os));
    game.registry.set(REGISTRY_MUSIC_ON, settings.musicOn);
    panel?.update(settings);
  };
  apply();

  // Hidden tab: suspend sound; visible again: resume (the synth checks the sound setting).
  const onVisibility = (): void => {
    const synth = game.registry.get?.(REGISTRY_SYNTH) as
      { setHidden?(h: boolean): void } | undefined;
    synth?.setHidden?.(doc.visibilityState === 'hidden');
  };
  doc.addEventListener('visibilitychange', onVisibility);

  const stopSettings = director.onSettingsChange(apply);
  const stopOs = watchOsReducedMotion(win, apply);

  // Closes the panel without the "user pressed Done" follow-up below.
  let silent = false;
  const closePanel = (): void => {
    silent = true;
    panel?.close();
    panel = null;
    settingsSeq++;
    settingsPending = false;
    factSeq++;
    factPanel?.close();
    factPanel = null;
    silent = false;
  };

  // A panel that did not load, or did not open: leave the menu usable.
  const release = (opener: (HTMLElement & { focus(): void }) | null): void => {
    menu.setInert(false);
    if (opener && typeof opener.focus === 'function') opener.focus();
  };

  const menu: ReturnType<typeof mountPauseMenu> = mountPauseMenu(doc, host, {
    buttonHost,
    feedback: {
      store: safeStorage(() => win.localStorage),
      chapterIds: CHAPTERS.map((c) => c.id),
      current: () => ({
        chapterId: director.state.chapterId ?? CHAPTERS[0]?.id ?? '',
        stepIndex: director.state.stepIndex ?? 0,
      }),
    },
    getMission: () => director.currentMission(),
    onPause: () => director.pause(),
    onResume: () => {
      closePanel();
      director.resume();
    },
    onOpenSettings: () => {
      if (panel || settingsPending) return;
      const seq = ++settingsSeq;
      const opener = doc.activeElement as (HTMLElement & { focus(): void }) | null;
      settingsPending = true;
      menu.setInert(true);
      const failed = (): void => {
        if (destroyed || seq !== settingsSeq) return;
        settingsPending = false;
        release(opener);
      };
      // Lazy: the panel's code is fetched on the click, so it stays out of the entry chunk.
      import('./ui/SettingsPanel').then(
        ({ openSettingsPanel }) => {
          if (destroyed || seq !== settingsSeq) return;
          settingsPending = false;
          try {
            panel = openOrUndo(doc, host, () =>
              openSettingsPanel(doc, host, {
                settings: director.state.settings,
                osPrefersReduced: readOsReducedMotion(win),
                onChange: (patch, o) =>
                  o === undefined ? director.updateSettings(patch) : director.updateSettings(patch, o),
                onClose: () => {
                  panel = null;
                  // Done or Escape in Settings: leave no pause buttons behind.
                  menu.setInert(false);
                  if (!silent && !destroyed && menu.isOpen()) menu.close({ resume: true });
                },
              }),
            );
          } catch (error) {
            console.error('Settings could not open', error);
            failed();
          }
        },
        failed,
      );
    },
    onOpenFactBook: () => {
      if (factPanel) return;
      const seq = ++factSeq;
      const opener = doc.activeElement as (HTMLElement & { focus(): void }) | null;
      menu.setInert(true);
      const failed = (): void => {
        if (destroyed || seq !== factSeq) return;
        release(opener);
      };
      // Lazy: the panel's code is fetched on the click, so it stays out of the entry chunk.
      import('./ui/FactBookPanel').then(
        ({ openFactBookPanel }) => {
          if (destroyed || seq !== factSeq || factPanel) return;
          try {
            factPanel = openOrUndo(doc, host, () =>
              openFactBookPanel(doc, host, {
                groups: factBook(CHAPTERS, director.state),
                onClose: () => {
                  factPanel = null;
                  menu.setInert(false);
                  if (!silent && !destroyed && menu.isOpen()) menu.close({ resume: true });
                },
              }),
            );
          } catch (error) {
            console.error('Fact book could not open', error);
            failed();
          }
        },
        failed,
      );
    },
    onExitToTitle: () => {
      closePanel();
      director.exitToTitle();
    },
  });

  // Menu button: hidden while the Title scene is active. The Title may not be in the
  // scene manager yet when the shell is created, so attach as soon as it is there.
  const onTitleUp = (): void => menu.setVisible(false);
  const onTitleDown = (): void => menu.setVisible(true);
  // The game boots into the Title (Boot, Preload, then Title): start hidden.
  menu.setVisible(false);
  let titleEvents: EventSource | null = null;
  const attach = (): void => {
    if (destroyed || titleEvents) return;
    const found = game.scene.getScene(SceneKey.Title)?.events;
    if (!found) return;
    titleEvents = found;
    found.on('start', onTitleUp);
    found.on('create', onTitleUp);
    found.on('shutdown', onTitleDown);
    if (game.scene.isActive(SceneKey.Title)) onTitleUp();
    game.events?.off('ready', attach);
    game.events?.off('poststep', attach);
  };
  attach();
  if (!titleEvents) {
    game.events?.on('ready', attach);
    // Fallback if the scene is added after ready: retry each frame until found.
    game.events?.on('poststep', attach);
  }

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      const bound = titleEvents as EventSource | null;
      bound?.off('start', onTitleUp);
      bound?.off('create', onTitleUp);
      bound?.off('shutdown', onTitleDown);
      game.events?.off('ready', attach);
      game.events?.off('poststep', attach);
      doc.removeEventListener('visibilitychange', onVisibility);
      stopSettings();
      stopOs();
      closePanel();
      menu.destroy();
    },
  };
}
