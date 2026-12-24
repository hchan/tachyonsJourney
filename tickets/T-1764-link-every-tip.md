---
id: T-1764
title: Link every tip to a science note, and fix five tips
kind: content
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1763]
files: [docs/SCIENCE-NOTES.md, src/story/scienceNoteLinks.ts, src/story/scienceNoteLinks.test.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch10-the-runaway-galaxies.ts, docs/TESTING.md]
---
## Goal
The 17 `chNN.tip.*` cards have no science-note link, so nothing checks their tags. The science checker found all 17 tags correct and five tips worth rewording. Use the rows and wording exactly.

1. Append these rows after SN-085 in `docs/SCIENCE-NOTES.md`:

```
| SN-086 | 02 | Stars fuse small atoms into bigger ones, hydrogen into helium first (`ch02.tip.star-kitchen`) | established | Hydrogen fuses into helium for most of a star's life. Later, helium fuses into carbon and oxygen. Only heavy stars go on to make elements up to about iron by fusion. | Astrophysics textbook | 2026-12-23 |
| SN-087 | 02 | The Sun turns about 600 million tonnes of hydrogen into helium every second (`ch02.tip.sun-fusion`) | established | Rounded. It follows from the Sun's power output, about 3.8 x 10^26 watts. About 4 million tonnes of that mass becomes energy each second; the rest becomes helium. | Astrophysics textbook | 2026-12-23 |
| SN-088 | 03 | The Sun's centre is about 15 million degrees Celsius and its surface about 5,500 (`ch03.tip.core-heat`) | established | Rounded. The core figure comes from solar models that agree with sound-wave and neutrino measurements. The surface means the layer we see, the photosphere. The thin outer corona is far hotter than the surface. | Solar physics textbook | 2026-12-23 |
| SN-089 | 04 | Each kind of atom absorbs its own colours, so dark lines show what a star's outer layers hold (`ch04.tip.starlight-barcode`) | established | The general rule behind the single lines in SN-048 to SN-063. A few dark lines come from gas between the stars or from Earth's air, and astronomers allow for those. | Astronomy textbook | 2026-12-23 |
| SN-090 | 04 | Human eyes are most sensitive to green-yellow light (`ch04.tip.eye-green`) | established | In daylight, sensitivity peaks near 555 nm. In dim light the peak moves towards blue-green, near 507 nm. Sensitivity affects how bright a colour looks, not whether an object stands out. | Vision science textbook | 2026-12-23 |
| SN-091 | 05 | Thousands of planets orbit other stars, and a few are in the Goldilocks zone (`ch05.tip.other-stars`) | established | Over 5,000 are confirmed. Only a small share are in the zone, and some of those are gas giants. Being in the zone means liquid water is possible, not that it is there (SN-074). | NASA Exoplanet Archive | 2026-12-23 |
| SN-092 | 06 | Leaves absorb red and blue light best, so they look green (`ch06.tip.green-leaves`) | established | Chlorophyll absorbs red and blue strongly and green weakly. Leaves still absorb most green light, but they reflect more green than red or blue. | Biology textbook | 2026-12-23 |
| SN-093 | 07 | Earth's tilt makes the seasons, not its distance from the Sun (`ch07.tip.seasons-tilt`) | established | The tilt is about 23.4 degrees. The half leaning towards the Sun gets higher Sun and longer days. Earth is closest to the Sun in early January, which is winter in the north. | Astronomy textbook | 2026-12-23 |
| SN-094 | 08 | Deeper rock layers are usually older, which helps put fossils in order (`ch08.tip.rock-layers`) | established | This is the law of superposition. It holds for sediment layers that have not been folded, tipped over or pushed out of order. For the game's own fossils, see SN-064 to SN-068. | Geology textbook | 2026-12-23 |
| SN-095 | 08 | Small burrowing, seed-eating mammals may have survived the asteroid (`ch08.tip.burrow-seeds`) | best-idea | Burrows could give shelter, and seeds could last when plants stopped growing. Fossils fit this idea, but many mammal kinds died out too, and the reasons some survived are still studied. | Palaeontology review | 2026-12-23 |
| SN-096 | 09 | Einstein was shown a compass at about five; magnets and currents spin motors (`ch09.tip.compass`) | established | Einstein told the compass story himself and gave his age as four or five. Magnetic force on a current is what turns an electric motor. | Einstein, Autobiographical Notes (1949); physics textbook for motors | 2026-12-23 |
| SN-097 | 10 | Hydrogen's exact colours show when light has been stretched (`ch10.tip.hydrogen`) | established | A shift towards red means the light was stretched. A shift towards blue means it was squashed, as with Andromeda, which is moving closer. For the visible hydrogen lines, see SN-048 to SN-051. | Astronomy textbook | 2026-12-23 |
| SN-098 | 11 | Real asteroid belts are mostly empty space (`ch11.tip.empty-belt`) | established | In our Solar System's main belt, asteroids about a kilometre or more across are typically very roughly a million kilometres apart. Spacecraft have crossed the belt safely many times. | Astronomy textbook | 2026-12-23 |
```

2. In `scienceNoteLinks.ts`, link each tip named in a row to that row. Also link `ch01.tip.linked-spins` to SN-040, `ch09.tip.balance` to SN-009, `ch10.tip.ruler` to SN-043 and `ch12.tip.cosmic-string` to SN-035.
3. The test looks ids up in `c.facts` only. Make it cover tips too, and require a link for every one.
4. New tip bodies (tags and titles do not change):
   - `ch10.tip.hydrogen`: "Hydrogen gives out light at a few exact colours, like a fingerprint. When those colours arrive shifted towards red, astronomers know the light has been stretched."
   - `ch08.tip.rock-layers`: "Mud and sand settle in layers and slowly turn into rock, so deeper layers are usually older. That helps scientists put fossils in order."
   - `ch04.tip.eye-green`: "In daylight, human eyes are most sensitive to green-yellow light. If a green lamp and a deep red lamp give out equal light energy, the green one looks much brighter to us."
   - `ch06.tip.green-leaves`: "Sunlight holds many colours. Leaves soak up red and blue light best, and bounce more of the green light back to your eyes. That is why most plants look green."
   - `ch10.tip.ruler`: "Nobody can walk to a galaxy with a tape measure. Hubble and Lemaître showed that stretched light can work as a ruler for far galaxies instead."
5. `docs/SCIENCE-NOTES.md` and `docs/TESTING.md`: say every chapter fact and every tip is linked.

## Acceptance
- Fails first: a new test asserts every tip id has a link, and lists the 17 missing ones.
- Every row tier equals its tip's tag. Bodies stay within the 35-word cap.
- Gate green, including build. dialogue-tone-editor reads the five new bodies.
