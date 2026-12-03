# HUMANITY 2046 — Real-Time Game QA, Playtesting & Performance Audit

- **Auditor:** `ANTIGRAVITY_CLI` (Independent Game QA, WebGL Performance, Reliability & Accessibility)
- **Audited Integration Commit:** `698c4f5557a4ffbb2fe2c4f8536ef12e5ed128c4` (`integration`)
- **Timestamp:** `2026-12-03T23:53:00+01:00`
- **Preview Endpoint:** `http://127.0.0.1:5176/` (`strictPort`)
- **Executable Suites:**
  - Baseline Acceptance: `app/tests/acceptance.mjs` (`11/19 PASS`, `8/19 FAIL` exposing open defects)
  - Real-Time Game Playtest Suite: `app/tests/playable-world-qa.mjs` (`4/9 PASS`, `5/9 FAIL` exposing unbuilt game/avatar/effect features)
  - Active-Movement Performance & Viewpoint Capture: `app/tests/game-qa-capture.mjs` → `app/audits/game-qa-698c4f5/game-qa-performance.json` + 8 viewpoint PNGs in `app/audits/game-qa-698c4f5/screenshots/`

---

## 1. Skill, Toolchain & Input Availability Audit

### Skills & Browser Tooling
- **Active Workspace Skills Verified:** `game-playtest`, `threejs-debugging`, `threejs-animation`, `threejs-assets`, `threejs-interaction`, `threejs-r3f`, `react-three-fiber-game`, `web-game-foundations` (project `.agents/skills/`), plus `frontend-design` and `ui-ux-pro-max` (`~/.agents/skills/`).
- **Missing External Tooling:** `webapp-testing` (Python Playwright) and `playwright` / `axe-core` npm packages are not installed. Per CODEX's acknowledgement of `REQUEST-QA-CX-001` in `CODEX.md` and `TASKS.md`, QA continues with the approved zero-new-dependency Node 22 + Chrome DevTools Protocol (CDP) suite; shared package installations remain deferred to CODEX.
- **Native `/browser` Subagent (`chrome-devtools-mcp`):** Explicitly invoked (`conversationId: 5305bff0-7edc-41fd-b723-09ce7814de24`). It reported honestly that Google Chrome's default profile does not have remote debugging enabled (`ENOENT /Users/kilanimoemen/Library/Application Support/Google/Chrome/DevToolsActivePort`). Respecting browser security controls, QA did **not** alter the user's Chrome profile and executed all browser playtests via isolated temp-profile headless Chrome (`Chrome/158.0.8127.91`, ANGLE Metal WebGL 2.0). To enable `/browser` MCP in future sessions, the director can enable `chrome://inspect/#remote-debugging` in Chrome.
- **Kluster Review Tools:** Still unavailable in this runtime; zero fabricated reviews.

### Missing Reference Inputs & Contract Alignment
1. **Newly Available & Read Completely:** `~/Desktop/Agents-coordination/SPECIFICATION.md` (`HUMANITY_2046_Complete_Project_Specification_v2.md`, 1,366 lines) and `CONTRACTS.md` v4.
2. **Still Absent on Disk (Reported Honestly):**
   - No **architectural reference photograph** was found in `~/Desktop/Agents-coordination/`, `docs/`, or `design_assets/`.
   - No **HTML layout prototype** was found (only Vite's `app/index.html`).
   - No **updated redesign directive** file (beyond `MASTER_PROMPT.md` and `SPECIFICATION.md`) or **official Nuit de l'Info Subject 2 / challenge statements** were found on disk.
3. **Architectural Contract Conflict Escalated to CODEX / Director:** Contract v4 explicitly states *"retain Vite, existing layout, Warm Living Archive palette and click/tap navigation (overrides WASD-first)"*, whereas this Real-Time Game QA Directive requires a **playable animated human avatar with WASD/Arrow walking, collision, and 9 creative interaction effects**. CODEX and the Director must publish Contract v5 (including a dev-only `window.__QA_STATE__` inspection hook for player coordinates, grounded state, animation clip, active year, and active exhibit) before implementation owners are expected to pass Suites `G1`, `G2.2`, and `G4`.

---

## 2. Integration Baseline vs Unmerged Worker Branches

| Check on `integration` (`698c4f5`) | Result |
|---|---|
| `npx tsc -b` | **PASS** (0 errors) |
| `npm run build` | **PASS** (entry `296.51 kB` / `95.37 kB` gzip; `MuseumCanvas` **`1,240.20 kB`** / `354.70 kB` gzip still triggers Vite >500 kB chunk warning) |
| `npm run lint` | **FAIL** (**9 errors** remaining from historical 11; all 9 ANTIGRAVITY-owned UI files) |
| `acceptance.mjs` (19 tests) | **11 PASS** (Suites A–D) / **8 FAIL** (Suite E: `E1`–`E8`) |
| `playable-world-qa.mjs` (9 tests) | **4 PASS** (`G2.1`, `G3.2`, `G3.3`, `G5.1`) / **5 FAIL** (`G1.1`, `G1.2`, `G2.2`, `G3.1`, `G4.1`) |

**Unmerged Worker Deliverables Observed (Read-Only Diff Inspection — Not Yet Integrated):**
- `agent/claude-3d` (`84cf065`, `READY_FOR_INTEGRATION`): Rebuilt Central Hall v2 (`central-hall.glb` 3.76 MB, 83,396 triangles, 21 draw primitives, procedural textures, 41-year helix armature, portal veils) AND fixed `QA-002` olive `loader.mjs` double-gunzip bug (verified magic bytes `0x1f 0x8b`). Ready for browser re-QA once CODEX merges into `integration`.
- `agent/antigravity-ui` (`26b9c4a` + active uncommitted UI edits): Wired 41-year `AnnualArchive`, `ExhibitEvidence`, `ThematicDirectory`, and extracted UI variant constants to address the 9 ESLint errors. Awaiting ANTIGRAVITY commit and CODEX integration.
- `kimi-content/` (uncommitted in integration workspace): 6 researched exhibits + 6 procedural GLBs — audited in Section 7 below in response to `REQUEST-KI-QA-001`.

---

## 3. Human Avatar & Real-Time Movement Audit (`Suite G1`)

| Criterion | Status (`698c4f5`) | Observed Behavior |
|---|---|---|
| Animated human avatar (idle, walk, blend, foot contact, turning) | **FAIL (P0)** | **Not implemented.** Zero avatar GLB, skinned mesh, skeleton, or animation mixer exists in the scene (`G1.1`). |
| Keyboard walking (`WASD` / Arrow keys) | **FAIL (P0)** | Holding `W`, `A`, `S`, `D`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight` produces **zero movement** (`G1.1`). |
| Mobile walking controls (joystick / directional pad) | **FAIL (P1)** | Zero touch joystick or directional controls in `390×844` mobile viewport (`G1.2`). |
| Camera-only movement rejection | **REJECTED for Game Directive** | Current build uses `OrbitControls` rotation + click-to-explore GSAP camera teleports only. |

---

## 4. Collision, Navigation & Chronology Audit (`Suites G2 & G3`)

- **OrbitControls Camera Drag (`G2.1` — PASS):** Dragging the pointer across the canvas smoothly rotates the camera with zero page errors and without altering room or year.
- **Collision & Wall Clipping (`G2.2` — FAIL, P1):** Zero physics/collision bounds exist. `MuseumScene.tsx` `CameraDirector` uses direct linear `gsap.to(camera.position)` between rooms; interpolating Hall (`[0, 3.6, 11.8]`) → Archive 01 (`[20.2, 2.8, 0]`) crosses radius `13.76 m` at angle `17.5°`, **clipping directly through the solid Hall drum wall** between the `0°` and `55°` portals (also confirmed by CLAUDE's `REQUEST-CL-CX-002`).
- **Chronology 2006–2046 (`G3.1` — FAIL, P1):** UI Timeline modal renders only **8** legacy markers (`[2006, 2007, 2012, 2015, 2016, 2022, 2035, 2046]`), not all 41 selectable years (`2006–2046`), and the visitor starts at `hall` (`selectedYear: null`) rather than `2006`.
- **Camera Orientation Stability (`G3.2` — PASS):** Orbiting the camera while inspecting `2007 The Personal Interface` preserves the active year (`2007`) and exhibit.
- **Documented vs Future Distinction (`G3.3` — PASS, partial):** Stepping from `2022` (documented) to `2035` (`The Ocean Commons`) visibly displays the speculative fiction banner, though full `evidenceStatus` badges, sources, and limitations are not yet rendered in `698c4f5`.

---

## 5. Creative Interaction Audit (`Suite G4`)

| # | Creative Effect | Status (`698c4f5`) | Notes |
|---:|---|---|---|
| 1 | Liquid cursor reveal | **NOT IMPLEMENTED** | Standard OS pointer cursor (`pointer`/`default`) only. |
| 2 | 3D page flythrough | **NOT IMPLEMENTED** | Only room-to-room GSAP camera anchor tweens. |
| 3 | Object click momentum | **NOT IMPLEMENTED** | Clicking artifacts opens drawer + moves camera; no spin/physics impulse. |
| 4 | Particle disintegration | **NOT IMPLEMENTED** | Only static rotating `PossibilityParticles` points cloud in Forum. |
| 5 | Genie scroll | **NOT IMPLEMENTED** | Body has `overflow: hidden` in 3D; no scroll-driven genie warp. |
| 6 | 3D product flip | **NOT IMPLEMENTED** | Exhibit notice is a flat 2D side/bottom drawer. |
| 7 | Hyperspace tunnel | **NOT IMPLEMENTED** | No warp/tunnel transition between eras or destinations. |
| 8 | Clip-path reveal | **NOT IMPLEMENTED** | Modals use standard opacity/translate/scale animations. |
| 9 | Cylinder carousel | **NOT IMPLEMENTED** | Collection/Timeline use flat vertical lists. |

*Note: **Agentic Build** is evaluated as the multi-agent engineering workflow (CODEX + CLAUDE + KIMI + ANTIGRAVITY + ANTIGRAVITY_CLI via shared contracts), **not** as a runtime visual effect.*

---

## 6. Architectural Visual Audit (8 Viewpoints on `698c4f5`)

Inspected `app/audits/game-qa-698c4f5/screenshots/v01-entrance.png` through `v08-camera-orbit-rotated.png`:

1. **Reference Photo Comparison (`BLOCKED`):** Cannot compare against the supplied architectural reference photograph because no reference image exists on disk.
2. **Central Hall (`v01`, `v02`, `v08`):** Open doorways (`Collection Walk`, `Archive 01`, `Archive 02`, `Archive 03`) stare straight into bare desert-like fog/void; bronze lintels pierce freestanding columns; all olive planters are empty (`QA-002`); rotated view (`v08`) causes the `Archive 02` `<Html>` label to collide visually with the central timeline sculpture spheres. *(Pending CLAUDE `84cf065` addresses Hall architecture, portal veils, and olive loading once merged.)*
3. **Chronological Corridor & Historical Exhibit (`v03`, `v04`):** `2007 The Personal Interface` label clipped at left edge (`"nterface"`); `2015` New Horizons floats detached above plinth; `pointLight` (`intensity={18}`) creates a harsh blown-out white specular spot on the 2007 glass surface; all surfaces untextured.
4. **Future Exhibit 2035 (`v05-future-exhibit-2035.png`):** **New visual defect observed:** `The Ocean Commons` sphere shows **visible shadow-acne / moiré surface banding** plus a blown-out cyan bloom hot spot from the `intensity={18}` point light, and the bronze ring hovers without physical mounting on the plinth.
5. **Satellite Gallery (`v06`) & Forum (`v07`):** Gallery curved ribs pierce central dais and benches; Forum `PossibilityTree` has detached floating oval icosahedron leaves and a flat-cut bare cylinder trunk; empty planters sink into the wooden bench ring.

---

## 7. Active-Movement Performance & Asset Streaming Baseline

- **Host & GPU:** macOS `darwin 27.2.0 (arm64)`, Apple M4 (10-core, 16 GB RAM), Chrome `158.0.8127.91`, WebGL 2.0 (`ANGLE Metal Renderer: Apple M4`). *Emulated mobile (`390×844` DPR 2) ran on desktop M4 — not real mobile hardware.*

| Active Scenario | Avg FPS | p50 | p95 | p99 | Max | Draw Calls | Triangles | Geometries | JS Heap | Streamed Wire |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Desktop Hall Continuous Orbit Drag | **60.0** | 16.7 ms | 16.8 ms | 16.8 ms | 16.8 ms | 130 | 39,905 | 101 | 13.73 MB | 0 B |
| Desktop Hall → Collection Walk Stream | **60.0** | 16.7 ms | 16.7 ms | 16.8 ms | 16.8 ms | **293** | 71,117 | 222 | 19.57 MB | 765.4 kB (2 GLBs) |
| Desktop Exhibit → 2035 Transition | **60.0** | 16.7 ms | 16.8 ms | 16.8 ms | 16.8 ms | **293** | 71,117 | 222 | 25.26 MB | 0 B (cached) |
| Desktop Hall → Gallery 01 Stream | **60.0** | 16.7 ms | 16.8 ms | 16.8 ms | 16.8 ms | 135 | 41,401 | 229 | 19.80 MB | 221.8 kB (1 GLB) |
| Desktop Hall → Forum Stream | **60.0** | 16.7 ms | 16.8 ms | 16.8 ms | 16.8 ms | 154 | 48,613 | **259** | 20.52 MB | 316.5 kB (1 GLB) |
| Emulated Mobile Hall → Collection Stream | **60.0*** | 16.7 ms | 16.7 ms | 16.8 ms | 16.8 ms | **250** | 58,601 | 171 | 22.15 MB | 765.4 kB |

*\*Desktop M4 GPU emulation only; **293 draw calls** in Collection Walk and **259 retained GPU geometries** (growing monotonically without disposal) pose serious frame-rate risk on real mid-range mobile GPUs.*

---

## 8. Independent Kimi Content & Source Verification (`REQUEST-KI-QA-001`)

Audited `kimi-content/exhibits/artifacts.additions.json`, `models/metadata.json`, and `models/validation-report.json`:

- **Factual & Primary Source Verification (Verified via Independent Web Search):**
  - `messenger-cure` (2020, `VERIFIED HISTORY`): WHO EUL (31 Dec 2020) and 2023 Nobel Prize (Karikó & Weissman) are accurate and well-scoped.
  - `black-hole-shadow` (2019, `VERIFIED HISTORY`): ESO `eso1907` (10 Apr 2019) and EHT ApJ Letters 875:L1 DOI (`10.3847/2041-8213/ab0ec7`) are accurate; reconstruction limitation clearly explained.
  - `fusion-ignition` (2022, `VERIFIED HISTORY`): NIF Dec 5, 2022 shot (3.15 MJ out vs 2.05 MJ laser / ~300 MJ wall-plug) and DOE/LLNL citations are accurate and refreshingly honest about dual-use & net-energy caveats.
  - `fusion-first-light` (2032, `PLAUSIBLE SCENARIO`): CFS ARC Virginia announcement (Dec 2024), Google 200 MW PPA (June 2025), IAEA *World Fusion Outlook 2025* (Oct 2025), and ITER timeline are **independently confirmed**. *Minor gap:* Add direct URL for the June 2025 Google 200 MW PPA mentioned in `extended.achievementOrScenario`.
  - `tailored-immunity` (2033, `PLAUSIBLE SCENARIO`): KEYNOTE-942 (*The Lancet* 2024) and Merck/Moderna **INTerpath-001** Phase 3 positive readout for intismeran autogene (ESMO 2026: 42% RFS reduction, HR 0.58) are **independently confirmed**, appropriately labeled `PLAUSIBLE SCENARIO` with sponsor-topline caveats.
  - `lunar-doorstep` (2038, `SPECULATIVE FUTURE`): Artemis II April 2026 crewed flyby and Shreya Chandra's April 2026 CSIS *Artemis Rewritten* report are **independently confirmed**, appropriately labeled `SPECULATIVE FUTURE`.
- **Defects Found in Kimi Deliverable (Assigned to KIMI):**
  1. **Insecure `http://` URL (`QA-027`, P2):** `lunar-doorstep` cites `http://aerospace.csis.org/wp-content/uploads/2026/04/Chandra_Artemis-Rewritten.pdf` instead of `https://` — violates Contract v4 HTTPS validation rule.
  2. **Contract v4 Schema Mismatch (`QA-028`, P2):** Uses custom `extended` sub-object and missing structured `sources[].{publisher, publishedAt, accessedAt, sourceType}` and `scenario.{currentBasis, assumptions, barriers, risks, confidenceExplanation}` required by Contract v4 (`src/types/content.ts`).
  3. **Excessive Mesh Splitting (`QA-029`, P2):** `messenger-cure.glb` contains **65 separate mesh objects** for only 3,644 triangles (65 draw calls for a single exhibit). Merge meshes by material (4 materials → ≤4 meshes).
  4. **Branch / Workspace Hygiene:** Delivered uncommitted inside CODEX's integration workspace (`kimi-content/`) instead of Kimi's registered `agent/kimi-research` worktree.

---

## 9. New & Updated Game QA Issues (`QA-023` – `QA-030`)

*(Continues directly from Baseline Issue Register `QA-001` – `QA-022` in `app/audits/baseline-698c4f5/QA-BASELINE-REPORT.md`, which all remain OPEN on integration commit `698c4f5`.)*

| ID | Sev | Component | Commit | Owner | Summary & Recommended Fix | Status |
|---|---|---|---|---|---|---|
| **QA-023** | **P0** | Player Avatar & Movement Controller | `698c4f5` | **CODEX** *(controller)* + **CLAUDE** *(rigged avatar GLB)* | **No animated human avatar or WASD/Arrow real-time walking controller (`G1.1`).** Repro: Enter museum and hold `W/A/S/D` or Arrow keys (`playable-world-qa.mjs` `G1.1`). Expected (Game QA Directive): Rigged animated human avatar (idle/walk/turn blending, ground contact, frame-rate-independent movement). Actual: Camera-only OrbitControls with click teleports. Rec: Resolve Contract v4 vs Game Directive with Director; implement rigged avatar + capsule controller + dev-only `window.__QA_STATE__` hook. | OPEN |
| **QA-024** | **P1** | Mobile Movement Controls | `698c4f5` | **ANTIGRAVITY** *(UI)* + **CODEX** *(input binding)* | **No mobile touch joystick or directional walking controls (`G1.2`).** Repro: Load `390×844` mobile and enter museum (`G1.2`). Expected: Accessible touch joystick / directional buttons with reduced-motion/2D alternative. Actual: None present. Rec: Add opt-in mobile movement controls when walking controller lands. | OPEN |
| **QA-025** | **P1** | `app/src/museum/MuseumScene.tsx` (`CameraDirector`) | `698c4f5` | **CODEX** | **Straight-line cross-room camera tweens clip through Central Hall drum wall & no collision bounds exist (`G2.2`).** Repro: Travel Hall → Archive 01 (`G2.2`). Expected: Waypoint routing through `PORTAL_<dest>_INNER/_OUTER` anchors and wall/column collision bounds. Actual: Linear `gsap.to` passes through drum wall at `17.5°` (`r = 13.76 m`). Rec: Route camera through CLAUDE's portal anchors (`REQUEST-CL-CX-002`) and add walkable collision mesh/bounds. | OPEN |
| **QA-026** | **P1** | UI & 3D Creative Interactions | `698c4f5` | **ANTIGRAVITY** *(UI/CSS)* + **CODEX** *(3D/WebGL)* | **0 of 9 requested creative interaction effects are implemented (`G4.1`).** Repro: Run `playable-world-qa.mjs` `G4.1`. Expected: Functional, reduced-motion-safe implementations of Liquid cursor reveal, 3D page flythrough, Object click momentum, Particle disintegration, Genie scroll, 3D product flip, Hyperspace tunnel, Clip-path reveal, and Cylinder carousel. Actual: 0/9 implemented. Rec: Scope approved effects into Contract v5 with keyboard + reduced-motion fallbacks before QA sign-off. | OPEN |
| **QA-027** | **P2** | `kimi-content/exhibits/artifacts.additions.json` (`lunar-doorstep`) | Uncommitted (`kimi-content/`) | **KIMI** | **Plaintext `http://` source URL fails Contract v4 HTTPS requirement.** Repro: Inspect `lunar-doorstep.sources[1].url`. Expected: Valid `https://` URL (and direct Google/CFS 200 MW PPA citation on `fusion-first-light`). Actual: `http://aerospace.csis.org/...`. Rec: Switch to `https://` and verify redirect/accessibility. | OPEN |
| **QA-028** | **P2** | `kimi-content/exhibits/artifacts.additions.json` | Uncommitted (`kimi-content/`) | **KIMI** *(schema: CODEX)* | **Exhibit JSON uses custom `extended` wrapper instead of Contract v4 `ExhibitContent` schema.** Repro: Compare against `CONTRACTS.md` v4 lines 144–147. Expected: Top-level `ExhibitContent` fields, typed `Source` metadata (`publisher`, `publishedAt`, `accessedAt`, `sourceType`), and `scenario` object. Actual: Legacy v2 `Artifact` + untyped `extended`. Rec: Migrate to `src/content/exhibits.ts` on `agent/kimi-research` once CODEX commits `src/types/content.ts`. | OPEN |
| **QA-029** | **P2** | `kimi-content/models/glb/messenger-cure.glb` | Uncommitted (`kimi-content/`) | **KIMI** | **65 separate mesh objects for 3,644 triangles causes unnecessary draw calls.** Repro: Inspect `kimi-content/models/metadata.json`. Expected: Static exhibit parts joined by material (`<=4–6` meshes). Actual: 65 mesh objects across 4 materials. Rec: Join static meshes by material in `build_artifacts.py` and re-export. | OPEN |
| **QA-030** | **P2** | `app/src/museum/MuseumScene.tsx` & `collection-artifacts.glb` (`v05`) | `698c4f5` | **CLAUDE / CODEX** | **Shadow-acne moiré banding & specular blowout on `2035 The Ocean Commons` sphere.** Repro: Inspect `v05-future-exhibit-2035.png`. Expected: Clean shading with balanced highlight and grounded plinth mount. Actual: Visible concentric shadow-acne rings on sphere, cyan bloom blob from `pointLight intensity={18}`, unmounted floating ring. Rec: Adjust `shadow-normalBias` / `shadow-bias`, lower exhibit point light intensity, and ground ring onto plinth. | OPEN |
