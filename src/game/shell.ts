import { resolveReducedMotion } from '../core/settings';
import type { Settings } from '../story/types';
import { SceneKey } from './scenes/keys';
import { applySettings, readOsReducedMotion, watchOsReducedMotion } from './ui/applySettings';
import { mountPauseMenu } from './ui/PauseMenu';
import { openSettingsPanel, type SettingsPanelHandle } from './ui/SettingsPanel';

/** Registry keys the scenes already read. */
export const REGISTRY_REDUCED_MOTION = 'reducedMotion';
export const REGISTRY_MUSIC_ON = 'musicOn';

interface EventSource {
  on(event: string, fn: () => void): unknown;
  off(event: string, fn: () => void): unknown;
}

/** The slice of Phaser.Game the shell uses, so tests can fake it. */
export interface ShellGame {
  canvas?: { parentElement: HTMLElement | null };
  registry: { set(key: string, value: unknown): unknown };
  scene: {
    getScene(key: string): { events: EventSource } | null;
    isActive(key: string): boolean;
  };
}

/** The slice of the Director the shell uses. */
export interface ShellDirector {
  readonly state: { readonly settings: Settings };
  updateSettings(patch: Partial<Settings>): void;
  onSettingsChange(fn: (s: Settings) => void): () => void;
  pause(): void;
  resume(): void;
  exitToTitle(): void;
}

export interface ShellOptions {
  doc: Document;
  win: Window;
  game: ShellGame;
  director: ShellDirector;
}

/**
 * Connects settings, the pause menu and the registry once, outside any scene.
 * It never starts or stops scenes; the Director does.
 */
export function createShell({ doc, win, game, director }: ShellOptions): { destroy(): void } {
  const host = game.canvas?.parentElement ?? doc.body;
  let panel: SettingsPanelHandle | null = null;
  let destroyed = false;

  const apply = (): void => {
    const settings = director.state.settings;
    const os = readOsReducedMotion(win);
    applySettings(doc.documentElement, settings, os);
    game.registry.set(REGISTRY_REDUCED_MOTION, resolveReducedMotion(settings, os));
    game.registry.set(REGISTRY_MUSIC_ON, settings.musicOn);
    panel?.update(settings);
  };
  apply();

  const stopSettings = director.onSettingsChange(apply);
  const stopOs = watchOsReducedMotion(win, apply);

  const menu = mountPauseMenu(doc, host, {
    onPause: () => director.pause(),
    onResume: () => {
      panel?.close();
      panel = null;
      director.resume();
    },
    onOpenSettings: () => {
      if (panel) return;
      panel = openSettingsPanel(doc, host, {
        settings: director.state.settings,
        osPrefersReduced: readOsReducedMotion(win),
        onChange: (patch) => director.updateSettings(patch),
        onClose: () => {
          panel = null;
        },
      });
    },
    onExitToTitle: () => {
      panel?.close();
      panel = null;
      director.exitToTitle();
    },
  });

  // Menu button: hidden while the Title scene is active.
  const titleEvents = game.scene.getScene(SceneKey.Title)?.events;
  const onTitleUp = (): void => menu.setVisible(false);
  const onTitleDown = (): void => menu.setVisible(true);
  // The game boots into the Title (Boot, Preload, then Title), so start hidden:
  // Title is not active yet when the shell is created.
  menu.setVisible(false);
  titleEvents?.on('start', onTitleUp);
  titleEvents?.on('create', onTitleUp);
  titleEvents?.on('shutdown', onTitleDown);

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      titleEvents?.off('start', onTitleUp);
      titleEvents?.off('create', onTitleUp);
      titleEvents?.off('shutdown', onTitleDown);
      stopSettings();
      stopOs();
      panel?.close();
      panel = null;
      menu.destroy();
    },
  };
}
