# Voice

Scope: how the narrator and each character sound, and the rules every story line, hint and fact card follows. Source of truth: the owner, the quotes in [../../README.md](../../README.md), and `.claude/rules/content-science.md`. Status: draft for owner decisions (marked **Open**); the rules taken from the content-science rule are current.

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

Rule 1's word count and rule 7's spelling are proposals. **Open V1:** confirm both.

## Narrator

The narrator (`speaker: 'narrator'`) carries most lines. It is a warm storyteller, a little playful, never a lecturer. It uses "..." for suspense the way the README does, at most once per line. It may speak to the player in hints and mission text, but not in story lines.

**Open V2:** should the narrator ever say "you" in story lines (the README never does)?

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

**Open V3:** does Einstein get spoken lines? If yes, they must be clearly story ("in this story, Einstein says") and never fake quotes.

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

## Open decisions

| Id | Question |
|---|---|
| V1 | Confirm the 20-word line target and UK spelling |
| V2 | May the narrator address the player as "you" in story lines? |
| V3 | Spoken lines for Einstein |
| V4 | The ch03 title in data is "The Birth of a Big Green ... I Mean Gamma Ray" (the README's "Incredible Hulk" is a brand name). Confirm the new joke |
