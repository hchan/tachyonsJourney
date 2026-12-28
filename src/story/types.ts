/**
 * Shared story and contract types (ADR 0003, 0004, 0006).
 *
 * This is a shared file and the costliest one to change later: saves, chapter data,
 * the Director and every mini-game depend on it. Pure: no phaser, three or DOM.
 */

/** Stable chapter ids, in display order. Ids never change; display numbers come from registry order. */
export const CHAPTER_IDS = [
  'ch01-she-said-yes',
  'ch02-lost-and-alone',
  'ch03-birth-of-gamma-ray',
  'ch04-escape-into-the-vacuum',
  'ch05-goldilocks-zone',
  'ch06-circle-of-life',
  'ch07-a-planet-called-earth',
  'ch08-dinosaurs-to-mammals',
  'ch09-smartest-man',
  'ch10-the-runaway-galaxies',
  'ch11-war-within-the-universe',
  'ch12-you-found-me',
] as const;

export type ChapterId = (typeof CHAPTER_IDS)[number];

/** Science tier shown to players on every fact (.claude/rules/content-science.md). */
export type FactTag = 'established' | 'best-idea' | 'what-if';

/** Mini-game families from docs/story/CHAPTERS.md; `placeholder` is PlaceholderMiniGame. */
export type MiniGameFamily =
  | 'dodge'
  | 'tap-sync'
  | 'platformer'
  | 'zone-hold'
  | 'colour-pick'
  | 'timing-ring'
  | 'ratio-mixer'
  | 'follow-string'
  | 'spin-pair'
  | 'merge-chain'
  | 'line-match'
  | 'layer-sort'
  | 'redshift-sort'
  | 'force-push'
  | 'placeholder';

/** The five endings. `phase-transition` is the default (ch12). */
export const ENDING_IDS = [
  'big-freeze',
  'big-crunch',
  'big-rip',
  'phase-transition',
  'no-end',
] as const;

export type EndingId = (typeof ENDING_IDS)[number];

export const DEFAULT_ENDING: EndingId = 'phase-transition';

/** Who speaks a line. Free-form cast name or the narrator; ids keep it stable. */
export type SpeakerId = string;

/** One line of dialogue or narration. `id` is stable (future localisation, saves, reviews). */
export interface StoryLine {
  readonly id: string;
  readonly speaker: SpeakerId;
  readonly text: string;
  /** Optional words for screen readers when `text` has symbols ("E = mc²"). Screen shows `text`. */
  readonly spoken?: string;
}

/** A named run of story lines, referenced by a `story` step. */
export interface StoryBeat {
  readonly id: string;
  readonly lines: readonly StoryLine[];
  /** Who and what is really there in this scene; laid over the chapter's `art` (`beatArt`). */
  readonly art?: BeatArt;
}

/** A tagged science fact. Shown with its tier label. */
export interface FactCard {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly tag: FactTag;
}

/** Data the chapter gives its mini-game; the scene decides how to use it. */
export interface MiniGameSpec {
  readonly id: string;
  readonly family: MiniGameFamily;
  readonly mission: string;
  readonly howToPlay: string;
  /** Optional short intro a mini-game shows above howToPlay. */
  readonly intro?: string;
  /** Shown after a failed attempt; kind, never shaming. */
  readonly hint: string;
  /** A card the game may show mid-play. */
  readonly tip?: FactCard;
}

/** One step in a chapter. Steps point at content by id; content lives in the Chapter. */
export type StepRef =
  | { readonly kind: 'story'; readonly beatId: string }
  | { readonly kind: 'setpiece'; readonly setpieceId: string }
  | { readonly kind: 'minigame'; readonly miniGameId: string }
  | { readonly kind: 'facts'; readonly factIds: readonly string[] }
  /** The chapter 12 fate choice (T-0445). `choiceId` names the question set; unknown ids carry on. */
  | { readonly kind: 'choice'; readonly choiceId: string };

export type StepKind = StepRef['kind'];

/** `placeholder`: no story yet; `draft`: seeded, unreviewed; `approved`: owner-approved. */
export type ChapterStatus = 'placeholder' | 'draft' | 'approved';

/** A prop the chapter shows, by id, placed in a named slot of the backdrop. */
export interface ChapterArtProp {
  readonly id: string;
  readonly slot: string;
}

/** Art manifest: ids only, never URLs (the asset layer resolves them). */
export interface ChapterArt {
  readonly backdrop: string;
  readonly props: readonly ChapterArtProp[];
  readonly cast: readonly string[];
}

/** How a cast member's face looks for one beat; no mood is the usual face. */
export type Mood = 'sad';

/** One beat's changes to the chapter art. A field given replaces the chapter's; `[]` means none. */
export interface BeatArt extends Partial<ChapterArt> {
  /** Two cast ids, neighbours in `cast`, drawn pressed together as one. */
  readonly joined?: readonly [string, string];
  /** Cast ids in `cast` whose face differs in this beat. */
  readonly moods?: Readonly<Record<string, Mood>>;
  /** Cast ids in `cast` who leave the stage, each when the line with that id (of this beat) starts. */
  readonly leaves?: Readonly<Record<string, string>>;
}

/** The art one story scene is built from. */
export type StagedArt = ChapterArt & Pick<BeatArt, 'joined' | 'moods' | 'leaves'>;

/** The chapter's art with the beat's laid over it; the chapter's own object when the beat has none. */
export function beatArt(
  art: ChapterArt | undefined,
  beat: BeatArt | undefined,
): StagedArt | undefined {
  if (!beat) return art;
  return {
    backdrop: beat.backdrop ?? art?.backdrop ?? 'backdrop-none',
    props: beat.props ?? art?.props ?? [],
    cast: beat.cast ?? art?.cast ?? [],
    ...(beat.joined ? { joined: beat.joined } : {}),
    ...(beat.moods ? { moods: beat.moods } : {}),
    ...(beat.leaves ? { leaves: beat.leaves } : {}),
  };
}

export interface Chapter {
  readonly id: ChapterId;
  readonly title: string;
  readonly status: ChapterStatus;
  readonly era: string;
  /** Optional motto shown on the opening card (not a science fact, so no tier tag). */
  readonly quote?: string;
  readonly scienceTopics: readonly string[];
  readonly steps: readonly StepRef[];
  readonly beats: readonly StoryBeat[];
  readonly facts: readonly FactCard[];
  readonly miniGame: MiniGameSpec;
  /** More mini-games a `minigame` step can name by id. */
  readonly extraMiniGames?: readonly MiniGameSpec[];
  /** Optional art manifest; a chapter without art is valid. */
  readonly art?: ChapterArt;
}

/** What a mini-game receives (ADR 0004). Randomness comes in as a seed. */
export interface MiniGameInit {
  readonly chapterId: ChapterId;
  readonly spec: MiniGameSpec;
  readonly difficulty: 'gentle' | 'normal';
  readonly reducedMotion: boolean;
  readonly seed: number;
}

/**
 * What a mini-game reports through `finish()`, exactly once. There is no `lost`:
 * failures retry inside the mini-game and a skip is offered after 2 of them.
 */
export interface MiniGameResult {
  readonly chapterId: ChapterId;
  readonly miniGameId: string;
  readonly outcome: 'won' | 'skipped';
  readonly failedAttempts: number;
}

export type TextSize = 'normal' | 'large' | 'huge' | 'max';

export interface Settings {
  readonly reducedMotion: boolean;
  readonly textSize: TextSize;
  /** Master: off silences everything. */
  readonly soundOn: boolean;
  /** Chapter pads only. */
  readonly musicOn: boolean;
  /** Cues and clicks. */
  readonly effectsOn: boolean;
  /** 0..1, scales the master gain. */
  readonly volume: number;
  readonly highContrast: boolean;
  /** Opt-in: swap the Tangerine script font for a plain sans font. */
  readonly plainFont: boolean;
}

/** Bump when SaveState changes shape and add a migration (T-0013). */
export const SAVE_VERSION = 2;

/** Versioned save. Keyed on stable ids, never on display numbers. */
export interface SaveState {
  readonly version: typeof SAVE_VERSION;
  readonly chapterId: ChapterId;
  readonly stepIndex: number;
  readonly completedChapters: readonly ChapterId[];
  readonly ending: EndingId | null;
  /** Every ending the player has seen, in ENDING_IDS order (v2; older saves are migrated). */
  readonly endingsFound: readonly EndingId[];
  readonly settings: Settings;
}
