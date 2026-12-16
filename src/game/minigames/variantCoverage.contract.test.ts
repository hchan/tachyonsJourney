import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../story/chapters';
import { MINIGAME_SCENES } from '../scenes/minigameMap';

/**
 * Variant coverage: a mini-game scene that serves more than one chapter must have each
 * of those chapters mentioned in its own test file(s) (ch11 once had no Dodge test).
 * Everything is derived from minigameMap.ts and CHAPTERS; files are read with node:fs.
 * A chapter counts as mentioned when its id or one of its mini-game ids appears.
 */

const GAMES_DIR = __dirname;

/** Scene key 'minigame-dodge' lives in the folder 'dodge'. */
function gameFolder(sceneKey: string): string {
  return join(GAMES_DIR, sceneKey.replace(/^minigame-/, ''));
}

function chapterOf(miniGameId: string) {
  const prefix = miniGameId.split('.')[0];
  return CHAPTERS.find((c) => c.id.startsWith(`${prefix}-`));
}

/** Test source of a game folder, with no way to run a build or a browser. */
function testSource(dir: string): string {
  if (!existsSync(dir)) return '';
  return readdirSync(dir)
    .filter((f) => f.endsWith('.test.ts'))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
}

/** For each scene used by 2+ chapters, the chapters that must appear in its test file. */
function sharedScenes(
  map: Readonly<Record<string, string>>,
): Map<string, { chapterId: string; miniGameIds: string[] }[]> {
  const byScene = new Map<string, Map<string, string[]>>();
  for (const [miniGameId, scene] of Object.entries(map)) {
    const chapter = chapterOf(miniGameId);
    if (!chapter) continue;
    const chapters = byScene.get(scene) ?? new Map<string, string[]>();
    chapters.set(chapter.id, [...(chapters.get(chapter.id) ?? []), miniGameId]);
    byScene.set(scene, chapters);
  }
  const out = new Map<string, { chapterId: string; miniGameIds: string[] }[]>();
  for (const [scene, chapters] of byScene) {
    if (chapters.size < 2) continue;
    out.set(
      scene,
      [...chapters].map(([chapterId, miniGameIds]) => ({ chapterId, miniGameIds })),
    );
  }
  return out;
}

/** Chapters a shared scene serves that its test source never mentions. */
function uncovered(map: Readonly<Record<string, string>>, source: (scene: string) => string): string[] {
  const missing: string[] = [];
  for (const [scene, chapters] of sharedScenes(map)) {
    const src = source(scene);
    for (const { chapterId, miniGameIds } of chapters) {
      const seen = [chapterId, ...miniGameIds].some((needle) => src.includes(needle));
      if (!seen) missing.push(`${scene}: ${chapterId}`);
    }
  }
  return missing;
}

describe('mini-game variant coverage', () => {
  it('finds the shared scenes from the map (Dodge, Platformer, Zone)', () => {
    const scenes = [...sharedScenes(MINIGAME_SCENES).keys()];
    expect(scenes).toEqual(
      expect.arrayContaining(['minigame-dodge', 'minigame-platformer', 'minigame-zone']),
    );
  });

  it('mentions every chapter a shared game serves in that game test file', () => {
    expect(uncovered(MINIGAME_SCENES, (s) => testSource(gameFolder(s)))).toEqual([]);
  });

  it('reports a chapter missing from a game test file', () => {
    const old = (s: string) => (s === 'minigame-dodge' ? "id: 'ch01.game'" : 'ch03.game ch08.game ch05.game ch07.game');
    expect(uncovered(MINIGAME_SCENES, old)).toEqual(['minigame-dodge: ch11-war-within-the-universe']);
  });
});
