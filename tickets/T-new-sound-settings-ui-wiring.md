---
id: T-new
title: Wire the new sound settings into connectSynth and shell
kind: feature
status: draft
chapter: none
parent: T-0220
size: S
model: sonnet
depends: [T-0220]
files: [src/game/audio/connectSynth.ts, src/game/audio/connectSynth.test.ts, src/game/shell.ts]
---
## Goal
connectSynth only calls setEnabled(!isMuted). It must also call setVolume(volume), setMusicEnabled(s.musicOn) and setEffectsEnabled(s.effectsOn) on start and on every settings change. Until T-0230 the panel still only shows a music checkbox, which now does not silence anything (musicOn alone is pads only). Consider bumping SAVE_VERSION to 2 with a contracts.test.ts update: T-0220 detects old saves by a missing soundOn key instead, because contracts.test.ts pins version 1.
