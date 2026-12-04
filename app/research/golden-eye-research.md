# KI-001 Research Brief — "A Golden Eye on Deep Time" (golden-eye, 2022)

**Agent:** KIMI · **Task:** KI-001 (bounded research stage of KIM-001) · **Date:** 2026-12-03 (Africa/Tunis)
**Scope:** source-backed research for the existing `golden-eye` exhibit (James Webb Space Telescope, first science images, 2022). Read-only inspection of `app/src/data/artifacts.ts` and `app/blender/exports/manifest.json` performed; no canonical content, CLAUDE asset, UI, manifest or dependency was modified. No external 3D-generation capability is claimed; artifact work used local Blender 5.0.1 (see KIM-001).

## 1. Verified historical claim (VERIFIED HISTORY)

> The James Webb Space Telescope's first full-colour science images and spectroscopic data were released on 12 July 2022, following its launch on 25 December 2021 aboard an ESA-supplied Ariane 5 and a six-month deployment and commissioning campaign at the Sun–Earth L2 point.

This claim is directly supported by primary NASA sources (§5). The existing exhibit record in `artifacts.ts` (year 2022, "first full-colour images, released in July 2022") is accurate and may stand; the date can be made exact (12 July 2022).

## 2. Contributors (for exhibit copy)

- **NASA** — mission lead; Goddard Space Flight Center managed development.
- **ESA** — launch services (Ariane 5 ECA) and the NIRSpec instrument; **CSA** — FGS/NIRISS.
- **Northrop Grumman** — prime contractor; **Ball Aerospace, L3Harris** — major contractors.
- **Space Telescope Science Institute** — mission operations, with ESA and CSA support.
- The international astronomy community — first observations were selected by representatives of NASA, ESA, CSA and STScI; thousands of researchers use the observatory.

Attribution caution: avoid "NASA's telescope" shorthand alone — it is a three-agency partnership with a large industrial and scientific base.

## 3. Human impact (documented, not speculative)

- Largest and most complex space observatory ever launched: 6.5 m primary mirror (18 gold-coated beryllium segments, ~25 m² collecting area — about 6.25× Hubble's), operating at 0.6–28.5 µm infrared.
- First images/data (12 July 2022) demonstrated all four science instruments at full power and opened research on early galaxies, stellar nurseries and exoplanet atmospheres (e.g., the WASP-96 b atmosphere spectrum released that day).
- Engineering legacy: 18 segments aligned in space to within a fraction of a wavelength — roughly 1/10,000th the width of a human hair — after a 25-year development.

## 4. Limitations and honest context

- The 12 July 2022 release documents *first images and commissioning success*, not any specific later discovery; per-object science claims need their own papers.
- Programme cost and schedule history is part of the honest record: ~25 years of development with documented slips (NASA's own FY2021 report rated the shipment milestone "Yellow — behind schedule"); the exhibit should not imply a smooth path. (Cost figures exist in GAO reporting but were not re-verified this session and are therefore not quoted.)
- Webb is an infrared observatory: it does not replace Hubble's visible-light role; "successor" framing should be "complement" framing.

## 5. Sources (retrieved and content-verified 2026-12-03)

| # | Source | Publisher | URL | publishedAt | sourceType |
|---|---|---|---|---|---|
| 1 | Webb's first images (mission page, first science images July 2022) | NASA Science | https://science.nasa.gov/mission/webb/webbs-first-images/ | null (living page) | primary |
| 2 | FY2022 Agency Financial Report — "released its first full-color images and spectroscopic data on July 12, 2022" | NASA | https://www.nasa.gov/wp-content/uploads/2023/11/fy2022-afr-version5-111522-c.pdf | 2022-11-15 | primary |
| 3 | Geithner (2022), JWST overview — launch 25 Dec 2021, Ariane 5 ECA to L2; 6.5 m / 25 m² segmented primary; 165 m² sunshield; partners ESA & CSA; 25-year development | NASA NTRS (NEPP/ETW presentation) | https://ntrs.nasa.gov/api/citations/20220009134/downloads/Geithner-2022-NEPP-ETW-Presentation-13-JUN-MON-1055-Geithner-v3.pdf?attachment=true | 2022-06-13 | institutional |
| 4 | Webb media kit — mirror/sunshield/instrument quick facts, WASP-96 b first spectrum, L2 orbit | NASA Science Mission Directorate | https://science.nasa.gov/wp-content/uploads/2024/08/webbmediakit.pdf | null | primary |
| 5 | Webb and Origami — 18 segments, 1.32 m each, alignment accuracy | NASA Science | https://science.nasa.gov/mission/webb/webb-and-origami/ | null (living page) | institutional |

Existing exhibit source (science.nasa.gov first-images page, #1) remains valid; #2 adds the exact date from an official NASA record.

## 6. Visual model accuracy — what a Webb maquette must show

For CLAUDE's existing `golden-eye` mesh in `collection-artifacts.glb` (read-only recommendation; CLAUDE owns the asset):

1. **Primary mirror:** 18 *hexagonal* segments forming one 6.5 m aperture, gold-coloured (gold-coated beryllium). Two side "wings" of 3 segments each are foldable — a sculptural cue worth keeping.
2. **Sunshield:** five layers, roughly 21 m × 14 m ("tennis court"), kite/diamond shaped, silver-lilac kapton — *below* the mirror. The mirror always faces away from the shield; a model that puts the mirror on the sun side is physically wrong.
3. **Secondary mirror:** small round mirror on a ~7 m tripod boom in front of the primary.
4. **Spacecraft bus + solar panel** on the sun-facing side of the shield.
5. **Scale note:** real observatory is ~20 m long; any exhibit model is a maquette and should say so.

## 7. Artifact inspection recommendations

- Inspect `collection-artifacts.glb` node `HOTSPOT_ARTIFACT_2022`/`golden-eye` in the actual renderer (not only Blender) for: segment count and hexagonality, mirror-vs-shield orientation, gold material response under the museum environment map, and silhouette legibility from the Collection Walk camera anchor.
- If the current sculpture is abstract (a golden disc/eye), that is acceptable as a visual metaphor provided the panel text does not claim it is a scale model; if a representational model is desired, KIMI can supply a validated GLB maquette under `public/models/exhibits/` on request (KIM-001 pipeline already proven on six new artifacts).
- Interaction suggestion for this exhibit (aligned with the approved vocabulary): **3D product flip** — Webb's 6.5 m segmented mirror against Hubble's 2.4 m monolith, teaching why segmentation made a foldable, launchable giant possible.
