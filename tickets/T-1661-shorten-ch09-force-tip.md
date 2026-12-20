---
id: T-1661
title: Shorten the ch09 compass tip and the ch12 cosmic-string tip
kind: content
status: ready
chapter: ch09-smartest-man
parent: T-1657
priority: low
size: S
model: sonnet
depends: [T-1657]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch12-you-found-me.ts, src/story/gameTips.test.ts, src/story/story-text-lint.test.ts]
---
## Goal
Owner approved this ticket on 2026-12-19. Two tip bodies are over the 35-word fact cap (the compass tip is also over the 40-word tip cap). Replace the bodies with exactly this wording (tags unchanged):

- ch09.tip.compass (established, 34 words): "When Einstein was about five, his father showed him a compass. He was amazed that an invisible force kept the needle pointing one way. Today, the push between magnets and electric currents spins motors."
- ch12.tip.cosmic-string (what-if, 34 words): "Some scientists wonder if thin cosmic strings exist. No one has ever seen one. Gravitational waves are tiny ripples in space itself. If cosmic strings are real, those ripples might help us find them."

Then remove the 'ch09-smartest-man:ch09.force' entry from KNOWN in gameTips.test.ts, and both entries from KNOWN_TIPS in story-text-lint.test.ts (keep the empty list or remove it cleanly, and update any known-key count test).

Wording revised 2026-12-19 so no other test changes: keep "electric current" (glossary.test.ts) and "No one has ever seen one" (ch09-ch12-tips.test.ts).

## Acceptance
- Whole-folder vitest src/story, typecheck, lint pass. ch12-friends-memory.test.ts still passes (it pins "Gravitational waves are tiny ripples in space itself.").
- Fails-first: with the KNOWN entries removed but the old text, the checks go red. Never commit that state.
- science-fact-checker and dialogue-tone-editor afterwards.
