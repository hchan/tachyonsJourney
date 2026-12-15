import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAUSE_TEXT } from './ui/PauseMenu';

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');

/** Returns problems linking docs/PLAYER-SHELL.md to the shell code (all read as text). */
function checkPlayerShellDoc(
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
  if (!/(key\s*===?\s*|case\s+)['"`]Escape['"`]/.test(pause)) problems.push('Escape key in code');
  if (!/(key\s*===?\s*|case\s+)['"`][pP]['"`]/.test(pause)) problems.push('P key in code');
  for (const label of ['Resume', 'Settings', 'Exit to title']) {
    need(doc, label, 'doc label');
    need(pause, `'${label}'`, 'pause menu label');
  }
  need(doc, '`createShell`', 'doc createShell');
  need(shell, 'export function createShell', 'shell createShell');
  need(main, 'createShell(', 'main wiring');
  for (const m of ['pause()', 'resume()', 'exitToTitle()']) {
    need(doc, `Director.${m}`, 'doc Director call');
    if (!new RegExp(`^\\s+${m.slice(0, -2)}\\([^)]*\\): void`, 'm').test(director)) {
      problems.push(`Director method: no definition of ${m}`);
    }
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
    expect(
      checkPlayerShellDoc(
        args[0].replace('Escape or P', 'Esc'),
        ...(args.slice(1) as [string, string, string, string, string]),
      ),
    ).not.toEqual([]);
    expect(
      checkPlayerShellDoc(
        ...(args.slice(0, 5) as [string, string, string, string, string]),
        args[5].replace('pause(): void', 'x(): void'),
      ),
    ).not.toEqual([]);
    const [doc, shell, apply, pause, main, director] = args;
    expect(
      checkPlayerShellDoc(doc, shell, apply, pause, main.replace('createShell(', 'x('), director),
    ).not.toEqual([]);
    expect(
      checkPlayerShellDoc(
        doc,
        shell,
        apply,
        pause.replace("'Exit to title'", "'Quit'"),
        main,
        director,
      ),
    ).not.toEqual([]);
    expect(
      checkPlayerShellDoc(doc, shell.replaceAll('musicOn', 'm'), apply, pause, main, director),
    ).not.toEqual([]);
  });
});
