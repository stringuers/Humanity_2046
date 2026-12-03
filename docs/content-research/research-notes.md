# KIM-001 — Research & Verification Log

**Author: KIMI · 2026-12-03 · Collection: first six exhibits (3 verified history + 3 labelled futures)**

Every source below was retrieved and read on **2026-12-03** (`accessedAt`). Dates marked `null` in `src/content/exhibits.ts` are genuinely undated on the source page — never invented. Artifact previews for visual inspection live in `./artifact-previews/`.

---

## 1. The Shadow of a Black Hole — 2019 · VERIFIED HISTORY · space

| Claim in the dossier | Supporting source |
|---|---|
| First direct image of a black hole's shadow unveiled 10 April 2019; M87, 55 million light-years, 6.5 billion solar masses | ESO press release eso1907, 2019-04-10 — https://www.eso.org/public/news/eso1907/ |
| Ring/shadow structure matches general-relativity predictions; reconstruction by independent teams from sparse interferometric data; ~20 µas resolution | EHT Collaboration, ApJL 875:L1, 2019-04-10 — https://doi.org/10.3847/2041-8213/ab0ec7 |
| Eight radio telescopes on four continents; atomic-clock synchronization; data shipped physically | ESO eso1907 (above) |

Honest-limitations carried into the exhibit: reconstruction, not a photograph; the image shows the glowing surroundings and shadow, not the event horizon surface; mass estimate carries documented measurement uncertainty.

## 2. The Messenger Cure — 2020 · VERIFIED HISTORY · health

| Claim in the dossier | Supporting source |
|---|---|
| WHO first emergency use validation of a COVID-19 vaccine 31 December 2020; paired warning on equitable access | WHO news item, 2020-12-31 — https://www.who.int/news/item/31-12-2020-who-issues-its-first-emergency-use-validation-for-a-covid-19-vaccine-and-emphasizes-need-for-equitable-global-access |
| Karikó & Weissman nucleoside base-modification discoveries enabled the platform; Nobel Prize in Physiology or Medicine 2023 | Nobel Assembly press release, 2023-10-02 — https://www.nobelprize.org/prizes/medicine/2023/press-release/ |

Honest-limitations carried into the exhibit: sources document emergency authorizations, not final full approvals; lives-saved figures are model-based estimates; December 2020 supply inequity is part of the record.

## 3. Starfire, Contained — 2022 · VERIFIED HISTORY · energy-materials

| Claim in the dossier | Supporting source |
|---|---|
| 5 December 2022 shot at NIF: 2.05 MJ laser on target, 3.15 MJ fusion yield — first ignition | US DOE announcement, 2022-12-13 — https://www.energy.gov/articles/doe-national-laboratory-makes-history-achieving-fusion-ignition |
| 192 beams; hohlraum/inertial confinement mechanism; stockpile-stewardship mission context | LLNL announcement, 2022-12-13 — https://www.llnl.gov/news/national-ignition-facility-achieves-fusion-ignition |

Honest-limitations carried into the exhibit: gain counts energy on target only — the laser system drew ~300 MJ from the wall; NIF is a research instrument, not a power-plant prototype; the dual (weapons-stewardship) purpose is presented plainly.

## 4. Fire Brought Home — 2032 · PLAUSIBLE SCENARIO · energy-materials

| Claim in the dossier | Supporting source |
|---|---|
| CFS announced ARC, a commercial fusion plant for Chesterfield County, Virginia | CFS via PR Newswire, 2024-12-17 — https://www.prnewswire.com/news-releases/commonwealth-fusion-systems-to-build-worlds-first-commercial-fusion-power-plant-in-virginia-302333787.html |
| ARC status, SPARC targeting net fusion energy; HTS magnet context | IAEA World Fusion Outlook 2025 (undated page, accessed 2026-12-03) — https://www-pub.iaea.org/MTCD/publications/PDF/p15935-25-02871E_WFO25_web.pdf |
| ITER baseline: research operations 2034, DT operations 2039 | ITER Organization (undated reference page) — https://www.iter.org/few-lines |

Scenario contract: `scenario.currentBasis` grounds the date; assumptions/barriers/risks arrays populated; confidence explained qualitatively — no fabricated probabilities. The 200 MW Google PPA detail in `currentBasis` derives from the CFS announcement ecosystem; treat as company-stated.

## 5. Vaccines Made to Measure — 2033 · PLAUSIBLE SCENARIO · health

| Claim in the dossier | Supporting source |
|---|---|
| KEYNOTE-942 phase 2b: personalized mRNA vaccine + pembrolizumab cut melanoma recurrence risk 44% vs pembrolizumab alone | The Lancet, 2024-02-17 — https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(23)02268-7/abstract |
| Phase 3 INTerpath-001 met primary endpoint (topline announced August 2026); first positive Phase 3 for an individualized neoantigen therapy; full results at ESMO 2026 | Merck & Co. press release, 2026-10-22 — https://www.merck.com/news/merck-and-moderna-will-present-results-from-landmark-phase-3-interpath-001-trial-for-intismeran-autogene-plus-keytruda-pembrolizumab-at-esmo-2026-presidential-symposium/ |

Honest-limitations carried into the exhibit: no individualized cancer vaccine is approved as of late 2026; topline ≠ full peer-reviewed data; shown for adjuvant melanoma only; per-patient manufacturing unsolved at scale.

## 6. The Lunar Doorstep — 2038 · SPECULATIVE FUTURE · space

| Claim in the dossier | Supporting source |
|---|---|
| Artemis programme: return to the Moon and building toward sustained presence; Artemis I 2022 uncrewed | NASA Artemis programme page (undated, accessed 2026-12-03) — https://www.nasa.gov/humans-in-space/artemis/ |
| 2026 programme restructuring: Artemis II crewed flyby April 2026; first landing moved to Artemis IV ~2028; Moon Base sequence (power, comms, rovers, habitats) through early 2030s; schedule-slip history | CSIS Aerospace Security Project, "Artemis Rewritten", cover dated 2026-04-20 (PDF) — https://aerospace.csis.org/wp-content/uploads/2026/04/Chandra_Artemis-Rewritten.pdf |

Scenario contract: labelled SPECULATIVE FUTURE in the exhibit's voice itself; the 2038 date is a narrative setting for examining what permanence requires, explicitly not a prediction.

---

## Related-exhibit link integrity

`relatedExhibitIds` reference the six pre-existing catalog artifacts (`personal-interface`, `genome-editors`, `pluto-encounter`, `learning-machine`, `golden-eye`, `ocean-commons`) plus new ids from this collection. Checked by `validate-content.ts`.

## Known limitations of this pack

- CODEX's CX-009 canonical content types (`src/types/content.ts`) have not landed; this pack compiles against `src/content/types-interim.ts`, which mirrors the Contract v4 field contract exactly. Swap is mechanical.
- GLBs are reimport- and preview-validated in Blender but **not yet rendered inside the app** — engine integration belongs to CODEX/CLAUDE.
- Official Nuit de l'Info challenge statements were never supplied; no compliance claims are made.
