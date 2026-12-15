import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAUSE_TEXT } from './ui/PauseMenu';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');

/** Returns problems linking docs/PLAYER-SHELL.md to the shell code (all read as text). */
export function checkPlayerShellDoc(
  doc: string,
  shell: string,
  apply: string,
  pause: string,
  main: string,
  director: string,
): string[] {
  const problems: string[] = [];
  const need = (hay: string, needle: string, why: string): void => {
    if (!hay.includes(needle)) problems.push(`${why}: missing ${needle}`);
  };
  for (const key of ['reducedMotion', 'musicOn']) {
    need(doc, `\`${key}\``, 'doc setting key');
    need(shell, key, 'shell setting key');
  }
  need(apply, 'data-reduced-motion', 'applySettings attribute');
  need(doc, '`data-reduced-motion`', 'doc attribute');
  need(doc, 'Escape or P', 'doc keys');
  need(pause, "e.key === 'Escape'", 'Escape key in code');
  need(pause, "e.key === 'p'", 'P key in code');
  for (const label of ['Resume', 'Settings', 'Exit to title']) {
    need(doc, label, 'doc label');
    need(pause, `'${label}'`, 'pause menu label');
  }
  need(doc, '`createShell`', 'doc createShell');
  need(shell, 'export function createShell', 'shell createShell');
  need(main, 'createShell(', 'main wiring');
  for (const m of ['pause()', 'resume()', 'exitToTitle()']) {
    need(doc, `Director.${m}`, 'doc Director call');
    need(director, `${m.slice(0, -2)}(`, 'Director method');
  }
  return problems;
}

describe('docs/PLAYER-SHELL.md', () => {
  const args = [
    read('../../docs/PLAYER-SHELL.md'),
    read('./shell.ts'),
    read('./ui/applySettings.ts'),
    read('./ui/PauseMenu.ts'),
    read('../main.ts'),
    read('./Director.ts'),
  ] as const;

  it('matches the shell code', () => {
    expect(checkPlayerShellDoc(...args)).toEqual([]);
  });

  it('uses the labels PauseMenu really shows', () => {
    expect([PAUSE_TEXT.resume, PAUSE_TEXT.settings, PAUSE_TEXT.exit]).toEqual([
      'Resume',
      'Settings',
      'Exit to title',
    ]);
  });

  it('fails on a mutated copy', () => {
    const [doc, shell, apply, pause, main, director] = args;
    expect(checkPlayerShellDoc(doc, shell, apply, pause, main.replace('createShell(', 'x('), director)).not.toEqual([]);
    expect(checkPlayerShellDoc(doc, shell, apply, pause.replace("'Exit to title'", "'Quit'"), main, director)).not.toEqual([]);
    expect(checkPlayerShellDoc(doc, shell.replaceAll('musicOn', 'm'), apply, pause, main, director)).not.toEqual([]);
  });
});
