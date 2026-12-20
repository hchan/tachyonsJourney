# Voice

Scope: how the narrator and each character sound, and the rules every story line, hint and fact card follows. Source of truth: the owner, the quotes in [../../README.md](../../README.md), and `.claude/rules/content-science.md`. Status: current; no open decisions; the rules taken from the content-science rule are current.

Lines live in `src/story/chapters/chNN-*.ts` as `StoryLine { id, speaker, text }`. The `dialogue-tone-editor` agent checks voice and the `science-fact-checker` agent checks facts on every story change.

## Rules for every line

| # | Rule | Example (from the chapter data) |
|---|---|---|
| 1 | One idea per line; aim for 20 words or fewer | "Tachyon was lost ... and all alone." |
| 2 | Plain words; a new science word is explained the first time | "A star like this one swells up, then slowly shrinks into a small, glowing white dwarf." |
| 3 | Kind tone; sad is fine, scary and gory are not | "Tachyon was sad to see Garry go." |
| 4 | Numbers with units and honest rounding | "about 3 billion years" |
| 5 | What-if ideas sound like what-ifs ("in this what-if", "maybe") | "Maybe Garry's journey did not end." |
| 6 | Present facts with their tier; "scientists think" for `best-idea` | [../SCIENCE-NOTES.md](../SCIENCE-NOTES.md) |
| 7 | UK spelling in new text ("centre", "colour") | `ch02.wedding.7`: "the centre of the star" |
| 8 | A hint names what to try next, never what went wrong with the child | "Harry is slower. Tap him first, then Helen a moment later." |
| 9 | No sarcasm aimed at the player; jokes come from the characters | Garry: "Try to keep up if you can! ;)" |
| 10 | Every line has a stable id `chNN.<beat>.<n>`; never reuse an id | `ch02.alone.2` |

Rule 1's word count and rule 7's spelling are confirmed (V1, see Decided).

## Narrator

The narrator (`speaker: 'narrator'`) carries most lines. It is a warm storyteller, a little playful, never a lecturer. It uses "..." for suspense the way the README does, at most once per line. It may speak to the player in hints and mission text, but not in story lines.

**V2 (decided):** the narrator never addresses the player directly in story lines; a general "you" is fine (see Decided).

## Characters

Speaker ids in use: `narrator`, `tachyon`, `girl-tachyon`, `tera`, `harry`, `helen`, `harry-and-helen`, `garry`. Who they are is in [CAST.md](CAST.md).

| Speaker | Sounds like | Do | Avoid |
|---|---|---|---|
| Tachyon | Curious, hopeful, easily moved | Questions ("Star? What's that?"), warm congratulations | Despair; even alone he is sad, not hopeless |
| Girl Tachyon / Tera | Shy at first, then playful and teasing | Short replies, gentle teasing ("No silly ...") | Anything that sounds like a grown-up romance |
| Harry and Helen | Excited, welcoming | Exclamations, inviting Tachyon along | Long speeches |
| Garry | Energetic kid, adventurous, a bit cheeky | Bravado, a wink | Talking down to Tachyon |
| Ingrid | Warm, a little dry, well-travelled | Gentle corrections ("Usually."), stretch puns | Lecturing; long number lines |
| Einstein | Not given spoken lines yet | Narrated only | Inventing quotes he never said |

**V3 (decided):** Einstein has no spoken lines; he is narrated (see Decided).

## Display of speaker names

`DialogueBox` shows a display name from `speakerName()` in `src/game/ui/speakers.ts` (for example `girl-tachyon` shows as "Girl Tachyon"; the narrator has no label), and the screen-reader text is `<name>: <text>` (T-0067).

## Words to use and avoid

| Use | Avoid | Why |
|---|---|---|
| "changed", "transformed", "gave his energy" | "died", "killed", "sacrifice" | Ch06 is a change, not a death |
| "rested", "faded softly" | "destroyed", "ripped apart" | Endings stay kind ([ENDINGS.md](ENDINGS.md)) |
| "scientists think" | "we know" (for `best-idea`) | Tier honesty |
| "in this story" | Plain claims of faster-than-light travel | SN-015 |
| "try again", "nearly!" | "wrong", "fail", "lose" | No shame on a miss |

## Decided

| Id | Question | Decision and evidence |
|---|---|---|
| V1 | The line-length target and spelling | Target 20 words a line, hard cap 25 enforced by the story-text lint (`MAX_LINE_WORDS` in `src/story/story-text-lint.test.ts:16`); UK spelling (the lint flags "cozy", `src/story/story-text-lint.test.ts:80`); existing uses, such as "cozy" in ch01, are grandfathered in `KNOWN_VIOLATIONS`, so the lint guards only new text. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| V2 | May the narrator say "you" in story lines | The narrator never addresses the player directly. A general "you", as in "you could still feel her warmth" (`src/story/chapters/ch12-you-found-me.ts:88`), is fine. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| V3 | Spoken lines for Einstein | None. He is narrated in every line (`src/story/chapters/ch09-smartest-man.ts:30-60`), so no quote is invented. Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
| V4 | The ch03 title joke | Keep "The Birth of a Big Green ... I Mean Gamma Ray" (`src/story/chapters/ch03-birth-of-gamma-ray.ts:6`, approved 2026-12-19). Decided 2026-12-19 under the owner's autonomy rule; owner may veto |
