# KIM-001 — Interaction & Placement Map

**Author: KIMI · updated 2026-12-04 for Claude's open-space segment (2022–2030)**

Designed for an avatar physically walking the chronology (`x = (year − 2026) × 3.6 m`). Techniques come only from the approved vocabulary (Contract v5, nine effects): liquid cursor reveal, clip-path reveal, genie scroll, cinematic 3D flythrough, object click momentum, particle disintegration, 3D artifact flip, hyperspace transition, spatial cylinder carousel.

## Domain mapping (director-approved; answers REQUEST-CL-CX-006)

| Physical hall | Domain | Thematic collections |
|---|---|---|
| D1 (nearest the spine) | HUMANITY | health · education · cooperation · culture |
| D2 (middle) | TECHNOLOGY | ai · space · cities |
| D3 (deepest) | PLANET | water-food · climate · energy-materials |

This adopts Claude's three-parallel-domain architecture and replaces his *proposed* theme grouping with the director's approved one (the physical bays are theme-agnostic; only signage and exhibit assignment change).

## Interaction map — resident segment exhibits (real bays)

| Exhibit | Year | Bay anchor | Domain | Technique | Narrative purpose |
|---|---|---|---|---|---|
| The Golden Eye Opens | 2022 | EXHIBIT_D2_2022 | TECHNOLOGY | clip-path reveal | Peeling back fairing, sunshield and mirror wings until the 18 hexagons open — folding as the price of ambition. |
| Starfire, Contained | 2022 | EXHIBIT_D3_2022 | PLANET | liquid cursor reveal | Two hidden ledgers (energy on target vs from the wall): the visitor discovers the footnote themselves. |
| Twice a Year | 2025 | EXHIBIT_D1_2025 | HUMANITY | object click momentum | Spinning a year-ring of 52 weekly ticks and stopping at 2 gold markers — the calendar as the breakthrough. |
| Boots Back on the Moon | 2028 | EXHIBIT_D2_2028 | TECHNOLOGY | cinematic 3D flythrough | Riding the descent to the south pole and choosing touchdown — a plan experienced with its risks attached. |

## Interaction map — future segments (bays not yet built)

| Exhibit | Year | Technique | Narrative purpose |
|---|---|---|---|
| The Shadow of a Black Hole | 2019 | cylinder carousel | Place telescopes on a turning globe; the blur sharpens into a ring as the baseline widens. |
| The Messenger Cure | 2020 | genie scroll | From vial to nanoparticle to a single swapped molecular letter — scale as storytelling. |
| Fire Brought Home | 2032 | 3D product flip | Flip between announced and delivered fusion timelines; place your own bet. |
| Vaccines Made to Measure | 2033 | particle disintegration | The mutation cloud scatters; the visitor chooses what to encode; the strand reassembles. |
| The Lunar Doorstep | 2038 | hyperspace transition | Managing power through a fourteen-day lunar night makes "staying is hard" visceral. |

Unused vocabulary entries (`hyperspace transition` in-segment, `genie scroll`) remain available for upcoming bays.

## Placement map — open-space segment (2022–2030)

Module-local runtime coordinates; plinth tops at y = 0.95; `x = (year − 2026) × 3.6`.
**Bold** = occupied by this collection. P1/P2 = physical cross-domain passages.

```
year →   2022    2023    2024    2025    2026    2027    2028    2029    2030
x (m) → -14.4   -10.8   -7.2    -3.6     0.0     3.6     7.2    10.8    14.4
D1      (free)   [P1]   (free) ■ twice   — ring —  (free)  (free)  (free)  (free)
HUMANITY                        -a-year
D2      ■ golden (free)  (free)  (free)  — ring —  (free) ■ boots  [P2]    (free)
TECH.     -eye                                             -back
D3      ■ fusion (free)  (free)  (free)  — ring —  (free)  (free)  (free)  (free)
PLANET   -ignition
```

18 of 22 bays remain honestly empty — the museum does not pad years. The 2026 column is the bronze-ring transition installation on the spine and holds no exhibits by design.

## Environmental storytelling (in `src/content/narrative.ts` → `segmentMoments`)

Movement-linked moments keyed to real nav anchors: hall entry (NAV_OPEN_SPACE_ENTRY), three domain thresholds (DOMAIN_D*_PATH), the 2026 bronze ring (INSTALLATION_2026), crossing into the future side (x > 0), passages P1 (2023) and P2 (2029), and the challenge-entrance approach (CHALLENGE_ENTRANCE_ch2, "not yet").

## Display platform

Segment exhibits mount on the physical plinths at the anchors above (plinth collider 1.4 × 1.0 × 0.8 m; exhibit anchor at plinth top, y = 0.95). GLB origins are grounded at base centre — place the artifact origin at the anchor point. Future-segment exhibits keep their earlier Collection Walk plinth proposal (~1.9–2.8 m display height).
