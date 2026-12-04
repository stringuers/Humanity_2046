# KIM-001 — Interaction & Placement Map

**Author: KIMI · 2026-12-03**

Designed for an avatar physically walking the Collection Walk (2006 → 2046). Techniques come only from the approved vocabulary: liquid cursor reveal, particle disintegration, 3D product flip, cylinder carousel, genie scroll, clip-path reveal, hyperspace transition.

## Interaction map

| Exhibit | Year | Technique | Narrative purpose |
|---|---|---|---|
| The Shadow of a Black Hole | 2019 | cylinder carousel | Placing telescopes on a turning globe makes the visitor *feel* why the array had to be Earth-sized — the blur sharpens into the ring only as the baseline widens. |
| The Messenger Cure | 2020 | genie scroll | The scroll carries the visitor from vial to nanoparticle to a single swapped molecular letter — scale as storytelling, ending on a forward link to 2033. |
| Starfire, Contained | 2022 | liquid cursor reveal | Sweeping reveals two ledgers (energy on target vs from the wall): the visitor discovers the footnote themselves instead of being told it. |
| Fire Brought Home | 2032 | 3D product flip | Flipping between announced and delivered timelines turns fifty years of fusion optimism into a physical gesture; the visitor then places their own bet. |
| Vaccines Made to Measure | 2033 | particle disintegration | The mutation cloud scatters and the visitor chooses what to encode — neoantigen selection experienced as a design decision with trade-offs, then reassembly into one strand. |
| The Lunar Doorstep | 2038 | hyperspace transition | The transition into the speculative wing doubles as the exhibit: managing power through a fourteen-day lunar night makes "staying is hard" visceral. |

Unused vocabulary entries (`clip-path-reveal`) remain available for the next collection.

## Placement map (Collection Walk)

Pre-existing artifacts in *italics*; new KIM-001 exhibits in **bold**. Zones per the master prompt: documented 2006–2026, researched 2027–2036, speculative 2037–2046.

```
2006 ──────────────────────────────── 2026 │ 2027 ────────── 2036 │ 2037 ──── 2046
                 DOCUMENTED                  │     RESEARCHED       │   SPECULATIVE
                                            │                      │
 2007 personal-interface                    │                      │
 2012 genome-editors                        │                      │
 2015 pluto-encounter                       │                      │
 2016 learning-machine                      │                      │
 2019 **black-hole-shadow** (space)         │                      │
 2020 **messenger-cure** (health)           │                      │
 2022 golden-eye                            │                      │
 2022 **fusion-ignition** (energy-materials)│                      │
                                            │ 2032 **fusion-first-light** (energy-materials)
                                            │ 2033 **tailored-immunity** (health)
                                            │ 2035 ocean-commons   │
                                            │                      │ 2038 **lunar-doorstep** (space)
```

Neighbour proposals (also in `src/content/spatial.ts`):

- **black-hole-shadow** (2019): walk position between *learning-machine* and *golden-eye*; space-gallery kin: *pluto-encounter*, *golden-eye*.
- **messenger-cure** (2020): between *learning-machine* and *golden-eye*; health-gallery kin: *genome-editors*.
- **fusion-ignition** (2022): shares the 2022 cluster with *golden-eye* — an intentional pairing of "seeing far" and "making fire".
- **fusion-first-light** (2032): first exhibit past the documented→researched transition; stands between its ancestor *fusion-ignition* (thematically) and *ocean-commons* (chronologically).
- **tailored-immunity** (2033): after *fusion-first-light*, before *ocean-commons*; health-gallery kin: *messenger-cure* (its narrative parent).
- **lunar-doorstep** (2038): beyond *ocean-commons*, currently the last exhibit on the walk — the speculative wing's anchor, reached through the hyperspace transition.

## Display platform (all six)

Collection Walk plinth; display height ~1.9–2.8 m to match existing artifact plinths; GLB origin grounded at plinth centre (y=0). Physical sizes and materials: `app/public/models/exhibits/metadata.json`.

## Text scales per exhibit (in `src/content/spatial.ts`)

- `shortLabel` — architectural plinth label, ≤ 8 words
- `yearMarkerText` — physical year marker at the walk position
- `proximityIntro` — 1–2 sentences, triggered by avatar proximity
- `oneSentenceImpact` — the sentence the visitor carries away
- full dossier — `src/content/exhibits.ts` (challenge / breakthrough / how-it-works / impact / limitations / sources)
