# HUMANITY 2046 — Independent QA, Performance, Visual & Accessibility Baseline Audit

- **Auditor:** `ANTIGRAVITY_CLI` (Independent QA, WebGL Performance, Reliability & Accessibility)
- **Audited Commit:** `698c4f5557a4ffbb2fe2c4f8536ef12e5ed128c4` (`integration` / `agent/antigravity-qa`)
- **Timestamp:** `2026-12-03T21:57:00+01:00`
- **Production Preview Endpoint:** `http://127.0.0.1:5176/` (`vite preview --port 5176 --strictPort --host 127.0.0.1`)
- **Executable QA Artifacts:**
  - Harness: `app/tests/cdp-harness.mjs`
  - Acceptance Suite: `app/tests/acceptance.mjs` (`node --test tests/acceptance.mjs`)
  - Metrics, A11y & Visual Capture Runner: `app/tests/audit-metrics.mjs` (`node tests/audit-metrics.mjs`)
  - Raw Metrics & DOM Audit JSON: `app/audits/baseline-698c4f5/metrics-and-a11y.json`
  - Visual Inspection Screenshots (16 PNGs): `app/audits/baseline-698c4f5/screenshots/`

---

## 1. Executive Summary & Limitations

### Scope & Honest Disclaimers
1. **Missing Source Specifications:** `~/Desktop/Agents-coordination/SPECIFICATION.md` and official Nuit de l'Info 2026 challenge statements are **not present on disk**. Requirements audited here come strictly from the complete 21-section `MASTER_PROMPT.md` and `CONTRACTS.md` (v1 + v2). No compliance is claimed for any competition challenge whose official brief is absent.
2. **Kluster Review Unavailable:** No Kluster automated review or dependency verification MCP tool is exposed in this runtime. No Kluster review is claimed or fabricated.
3. **Hardware Disclosure:** Browser tests and FPS measurements ran on **macOS (`darwin 27.2.0 arm64`), Apple M4 (10-core, 16 GB RAM), Chrome `158.0.8127.91` (`ANGLE Metal Renderer: Apple M4`, WebGL 2.0)**. Mobile tests (`390×844`, DPR 2, touch emulation) ran in desktop Headless Chrome on Apple M4 — **not** on a physical mid-range smartphone. Mobile FPS measurements reflect desktop GPU acceleration and do not certify real mobile GPU performance.
4. **Testing Toolchain:** Zero dependencies were added to `app/package.json` or `app/package-lock.json` (CODEX-owned). The executable suite runs natively on Node `v22.16.0` (`node:test` + built-in `WebSocket`) driving local Chrome via Chrome DevTools Protocol (CDP). Formal Playwright + `axe-core` dependency request (`REQUEST-QA-CX-001`) has been submitted to CODEX.

### Baseline Gate Scorecard (Commit `698c4f5`)
| Gate | Status | Result |
|---|---|---|
| TypeScript (`npx tsc -b`) | **PASS** | 0 errors |
| Production Build (`npm run build`) | **PASS (with warning)** | Built in 4.31s; `MuseumCanvas` chunk **1,240.20 kB** (354.70 kB gzip) triggers Vite >500 kB warning |
| ESLint (`npm run lint`) | **FAIL** | **9 errors, 0 warnings** (reduced from 11 → 9 after CX-004; all 9 in ANTIGRAVITY-owned UI files, 8 in unused shadcn files) |
| Core Engine & Baseline Acceptance (`Suites A–D`, 11 tests) | **PASS** | **11/11 passed** (direct `?mode=2d` zero-3D load, 2D journey, 3D navigation, persistence, reduced motion, `webglcontextlost`, disabled WebGL, 404 GLB fallback) |
| Product, Visual, Reliability & A11y Gates (`Suite E`, 8 tests) | **FAIL** | **0/8 passed** — 8 reproducible defects verified (branding, 41 years, evidence/sources UI, nested `<main>`, mobile overlap, Escape on `ArtifactNotice`, broken olive trees, React `removeChild` error on 3D→2D unmount) |
| Security Dependency Audit (`npm audit`) | **WARN** | **20 total** (1 critical, 12 high, 6 moderate, 1 low); **3 production** (`cross-spawn` critical, `lodash` high, `zod` high) — all from unused scaffolded dependencies |

---

## 2. Verification of Previously Reported Issues

| Previously Reported Item | Verified Current Status at `698c4f5` |
|---|---|
| 11 ESLint errors | **Partially resolved (11 → 9 errors).** CODEX resolved the 2 `MuseumBoundary.tsx` unused-parameter errors. Remaining 9 errors are all ANTIGRAVITY-owned: `MuseumPanels.tsx:204` (`react-hooks/set-state-in-effect`), `components/ui/sidebar.tsx:611` (`react-hooks/purity`), and 7 `react-refresh/only-export-components` errors in unused `components/ui/{badge,button-group,button,form,navigation-menu,sidebar,toggle}.tsx`. |
| 1.54 MB JavaScript chunk warning | **Partially mitigated, warning still active.** Entry chunk dropped from 1,536.07 kB → **296.51 kB** (95.37 kB gzip), and direct `?mode=2d` downloads only 98.5 kB wire JS. However, deferred `MuseumCanvas-YusPzDGF.js` is **1,240.20 kB** (354.70 kB gzip) and still triggers Vite's >500 kB chunk warning. Total immersive JS remains ~1,536.71 kB minified / 450.07 kB gzip. |
| Pending browser acceptance testing | **Executed.** 19 automated browser tests (`acceptance.mjs`) + full network/FPS/a11y telemetry (`audit-metrics.mjs`) + 16 visual screenshots inspected. |
| Unavailable Kluster verification | **Still unavailable.** No Kluster MCP review tool is exposed in this environment. |

---

## 3. Functional Acceptance Matrix

| Requirement | Status | Observed Evidence |
|---|---|---|
| Landing page & welcome card | **PARTIAL** | Renders and enters smoothly (`C1`, `01-desktop-welcome.png`), but branded *"The Memory of Tomorrow"* instead of **HUMANITY 2046** (`E1`). |
| Museum entry (no account) | **PASS** | Immediate entry via *"Enter the museum"* or `?mode=2d` with zero account gate (`B1`, `C1`). |
| Central Hall & 3D scene loading | **PARTIAL** | Loads in 980 ms (`sceneReady: true`), non-blank WebGL 2.0 canvas (`C1`), but olive trees fail to load (`E7`) and doorways open into empty void (`02-desktop-central-hall.png`). |
| Camera transitions | **PASS** | Smooth GSAP transitions between Hall, Collection, Galleries, Forum, and artifacts (`C2`); instant cut in reduced motion (`D1`). |
| Click-to-explore & tap-to-explore | **PASS** | All room hotspots, artifact markers, and UI buttons navigate reliably (`C2`). |
| Guided mode | **PARTIAL** | Desktop suggestion pill advances through unviewed artifacts/galleries (`C2`). On 390×844 mobile, Guide button is hidden from header and `.guided-next` overlaps `.room-intro` by **19,032 px²** (`E5`, `12-mobile-guided-overlap.png`). |
| Free exploration | **PASS** | OrbitControls rotation + click-to-explore destinations work without game controls. |
| Museum map | **PARTIAL** | Unlocks rooms only after discovery (`C2`, `08-desktop-map-modal.png`). On mobile (`<=700px`), all room labels vanish leaving 8 identical unlabeled 36×36px circles (`14-mobile-map-modal.png`). |
| Interactive hotspots & artifact inspection | **PARTIAL** | Opening artifacts, Previous/Next, and audio narration work (`C2`). Opening from Collection dialog loses focus to `BODY` so `Escape` fails to close `ArtifactNotice` (`E6`). |
| Gallery navigation (10 thematic vs 5 challenge) | **PARTIAL** | 5 challenge slots (`gallery-01`..`gallery-05`) navigate and restore thresholds (`C2`), but the **10 thematic collections** in `catalog.ts` are not exposed anywhere in UI. |
| All 41 year markers & direct year selection | **FAIL** | `catalog.ts` & `selectYear` exist, but UI Timeline panel still renders only **8** legacy markers (`E2`, `09-desktop-timeline-modal.png`), and 3D sculpture still uses 8 nodes. |
| Historical evidence & future scenario labels | **PARTIAL** | `ocean-commons` displays `"Speculative fiction · not a documented achievement"`, but `evidenceStatus` (`VERIFIED HISTORY`, `SPECULATIVE FUTURE`, etc.), `sources`, and `limitations` are **not rendered** in either 3D or 2D UI (`E3`). |
| Source links | **FAIL** | Primary source URLs exist in `artifacts.ts` (CX-006) but zero source links are rendered in the DOM (`E3`). |
| Challenge interactions | **BLOCKED** | Threshold prelude works and honestly states challenge is unbuilt (`06-desktop-gallery-modal.png`); actual challenges awaiting official briefs. |
| Visitor progression & Forum of Possibilities | **PARTIAL** | Viewed artifacts + surveyed galleries update percentage (0%–100%) and persist across reload (`C2`). Forum copy inaccurately mentions *"six completed challenges"* instead of 5. |
| Saved discoveries | **PASS** | Persisted in `localStorage` (`memory-of-tomorrow-v1`), sanitized on restore (`C2`). |
| Accessible 2D mode | **PARTIAL** | Direct `?mode=2d` loads 0 bytes of 3D JS/GLB (`B1`) and supports rooms/artifacts/thresholds/Forum/reset (`B2`). Missing: 41-year timeline, 10 thematic collections, evidence/sources/limitations, audio notice, reduced-motion/sound controls, reset confirmation, and has nested `<main>` (`E4`). |
| Reduced-motion mode | **PASS** | Both OS `prefers-reduced-motion: reduce` and Settings toggle switch to `frameloop="demand"` and instant camera cuts (`D1`). |
| WebGL failure recovery | **PARTIAL** | `webglcontextlost` (`D2`), disabled WebGL (`D3`), and 404 GLB (`D4`) all fall back to 2D mode, **but** unmounting 3D→2D throws an uncaught React DOM `NotFoundError: removeChild` (`E8`), and no explanatory notice tells the visitor why fallback occurred. |

---

## 4. 3D Visual Quality Assurance Findings (Screenshot Inspection)

All 16 screenshots in `app/audits/baseline-698c4f5/screenshots/` were directly inspected:

1. **Missing Biophilic Olive Trees (`01`, `02`, `07`):** Every planter in Central Hall and the Forum is **completely empty**. Console logs: `Vegetation could not be loaded; architectural planters remain. TypeError: Failed to fetch`. Root cause: `public/models/olive/loader.mjs:8` pipes `fetch('data.json.gz')` through `new DecompressionStream('gzip')`, while `vite preview` serves `.gz` files with `Content-Encoding: gzip` (already decompressed by Chromium), causing decompression failure.
2. **Severe Geometry Intersections (`01`, `02`, `05`, `07`):**
   - **Central Hall (`01`, `02`):** Bronze doorway lintels for Archive 02 and Archive 03 pierce horizontally straight through the freestanding columns.
   - **Gallery Module (`05-desktop-gallery-01.png`):** Curved architectural brown ribs intersect directly into the circular green central dais and clip through both wooden side benches.
   - **Forum (`07-desktop-forum.png`):** Empty olive planters sink halfway into the curved perimeter wooden bench ring.
3. **Empty Void Through Hall Doorways (`01`, `02`, `11`, `12`):** Because `Destination` unmounts inactive rooms, looking through the Central Hall's open doorways (Collection Walk, Archive 02, Archive 03) reveals bare pale-green fog/void and an exposed ground plane instead of architectural depth or portals.
4. **Detached Floating Geometry (`03`, `07`):**
   - **Forum Possibility Tree (`07`):** Dozens of low-poly `icosahedronGeometry` leaves float detached in mid-air disconnected from the cylindrical branches, atop a flat-cut bare cylinder trunk.
   - **Collection Walk (`03-desktop-collection-walk.png`):** The 2015 New Horizons model (`pluto-encounter`) floats unmounted above its plinth with a detached white disc hovering above it.
5. **Camera / Label Framing & Specular Blowout (`03`, `04`, `13`):**
   - **Collection Walk (`03`):** The `2007 The Personal Interface` `<Html>` label is clipped off the left viewport edge (`"nterface"`) at the default camera angle.
   - **Artifact Inspection (`04`):** `pointLight` (`intensity={18}`) positioned right in front of the 2007 phone creates a harsh blown-out cyan/white specular hot spot across the screen.
   - **Mobile Artifact Inspection (`13-mobile-artifact-notice.png`):** The bottom sheet (`max-height: 68dvh`) covers ~85% of the 3D artifact, leaving only the top edge peeking beneath a redundant oversized `<Html>` banner.
6. **Flat Untextured Materials & Overexposed Floor (`01`–`07`):** All 5 GLBs have **0 embedded textures**; limestone floors appear blown-out flat cream with almost no surface detail, roughness variation, or ambient occlusion grounding.

---

## 5. Performance Engineering Baseline

### Environment
- **Host:** macOS `darwin 27.2.0 (arm64)`, Apple M4 (10 cores), 16 GB RAM
- **Browser:** Headless Chrome `158.0.8127.91`, WebGL 2.0 (`ANGLE Metal Renderer: Apple M4`)
- **Build Artifacts (`dist/`):**
  - Entry JS (`index-CrS4lwxo.js`): **296.51 kB** minified / **95.37 kB** gzip
  - Deferred 3D Renderer (`MuseumCanvas-YusPzDGF.js`): **1,240.20 kB** minified / **354.70 kB** gzip *(triggers >500 kB Vite warning)*
  - Workbox Runtime (`workbox-window.prod.es5-*.js`): **5.75 kB** minified / **2.36 kB** gzip
  - Stylesheet (`index-gKt2tFd3.css`): **106.79 kB** minified / **19.33 kB** gzip
  - PWA Precache: **5 entries / 91.50 KiB** (0 GLBs precached)

### Measured Network Transfer (Cold SW-Bypassed Wire Bytes vs Warm Cache)
| Scenario | Requests | Wire Transfer | JS | CSS | Fonts | GLB | Olive | Other | Timing |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Cold 2D Direct (`?mode=2d`)** | 12 | **235.7 kB** | 98.5 kB | 19.7 kB | 91.1 kB | **0 B** | **0 B** | 26.3 kB | 410 ms load |
| **Cold 3D Central Hall** | 19 | **2,000.0 kB (1.91 MiB)** | 453.9 kB | 19.7 kB | 114.8 kB | 1,377.4 kB | 7.9 kB* | 26.3 kB | 980 ms `sceneReady` |
| **Nav → Collection Walk (inc.)** | 2 | **765.4 kB** | 0 B | 0 B | 0 B | 765.4 kB | 0 B | 0 B | 2,998 ms (incl. 1.45s tween) |
| **Nav → Gallery 01 (inc.)** | 1 | **221.8 kB** | 0 B | 0 B | 0 B | 221.8 kB | 0 B | 0 B | 2,060 ms (incl. 1.45s tween) |
| **Nav → Forum (inc.)** | 1 | **316.5 kB** | 0 B | 0 B | 0 B | 316.5 kB | 0 B | 0 B | 2,064 ms (incl. 1.45s tween) |
| **Warm 3D Hall Reload** | 17 | **1.6 kB** | 0.5 kB | 0.2 kB | 0.9 kB | 0 B (SW) | 0 B (SW) | 0 B | 1,626 ms `sceneReady` |

*\*Note: `olive/pack-1.bin.gz` (224.9 kB) did not transfer because `data.json.gz` failed decompression. Total GLB assets on disk: **2,679.5 kB (2.56 MiB)** — well within the 10 MB essential 3D target.*

### Measured Runtime Performance & WebGL Complexity
| View | Avg FPS | p95 Frame | Max Frame | Draw Calls | Triangles | Geometries | Textures | JS Heap Used |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Desktop 1440×900 — Hall (Idle) | 55.4 | 33.3 ms | 33.4 ms | 130 | 39,905 | 101 | 20 | 15.05 MB |
| Desktop 1440×900 — Collection (Active) | 59.3 | 16.7 ms | 33.4 ms | **290** | 71,249 | 204 | 20 | 22.42 MB |
| Desktop 1440×900 — Gallery 01 | 60.4 | 16.7 ms | 16.8 ms | 135 | 41,401 | 213 | 20 | 27.97 MB |
| Desktop 1440×900 — Forum | 60.5 | 16.7 ms | 16.8 ms | 154 | 48,613 | **248** | 20 | 24.64 MB |
| Desktop 1440×900 — Reduced Motion (Idle) | 60.6* | 16.7 ms | 16.8 ms | N/A (`demand`) | N/A | N/A | N/A | 14.15 MB |
| Emulated Mobile 390×844 DPR 2 (on M4!) | 60.7 | 16.7 ms | 16.8 ms | 95 | 29,821 | 68 | 20 | 16.28 MB |

*\*`requestAnimationFrame` callback rate is 60 Hz, while R3F `frameloop="demand"` skips WebGL redraws when idle (`__MUSEUM_METRICS__` remains `null` until 12 WebGL frames render).*

### Performance Engineering Diagnosis & Recommendations
1. **1,240.20 kB `MuseumCanvas` Chunk:** Split Three.js core, `@react-three/drei`, `@react-three/postprocessing` + `postprocessing`, and `gsap` via Rollup `manualChunks` and lazily import `EffectComposer` (skip loading postprocessing entirely on mobile/reduced-motion/low-tier GPUs).
2. **High Draw Calls in Collection Walk (290 draw calls!):** Unmerged submeshes in `central-hall.glb` (111 nodes) + `collection-walk.glb` (35 nodes) + `collection-artifacts.glb` (82 nodes) + 18 individual branch meshes in `PossibilityTree` + 8 cloned (non-instanced) `OliveTrees` (which would add 216k vertices when fixed!). Merge static architectural geometry by material and use `InstancedMesh` for planters, branches, and olive foliage.
3. **Continuous Idle Rendering:** Default `frameloop="always"` burns GPU continuously even while reading modals (`Map`, `Collection`, `Timeline`, `ArtifactNotice`) or sitting idle. Consider pausing/throttling `EffectComposer` or switching to `demand` when modals are open.
4. **Monotonic Geometry Growth (101 → 248 geometries):** `useGLTF` retains every visited room's GPU buffers in cache indefinitely (`dispose={null}`). Acceptable at 2.56 MiB today, but will require LRU unloading as 10 thematic galleries are added.
5. **Unused Dependency & CSS Bloat:** ~52 unused `src/components/ui/*` components + unused packages (`recharts`, `zod`, `react-router`, `cmdk`, `vaul`, `embla-carousel-react`, `date-fns`, `react-day-picker`, `react-hook-form`, `sonner`, `next-themes`, etc.) inflate `node_modules`, `index.css` (106.79 kB), and security surface.

---

## 6. Accessibility Audit (WCAG 2.1 AA)

1. **Nested `<main>` Landmark (P1 — `E4`):** In 2D mode, `App.tsx:16` wraps `<AccessibleMuseum />` inside `<main className="museum-app is-2d">`, and `AccessibleMuseum.tsx:33` renders a second `<main className="accessible-main">`. Violates ARIA landmark rules (`2 <main>` elements).
2. **`ArtifactNotice` Escape Key & Focus Management Broken (P1 — `E6`):** Opening an exhibit from the `Collection` Radix Dialog closes the dialog and returns focus to `BODY` asynchronously; `ArtifactNotice` only binds `onKeyDown` on `<aside>` (not `window`) and does not restore focus to the opener on close. Pressing `Escape` fails to close the notice.
3. **Radix Modal Focus Restoration Broken (P2 — `keyboardAudit`):** Opening `Map` from the header button and closing with `Escape` did **not** restore focus to `button[aria-label="Map"]` (`mapDialogRestoresFocusOnEscape: false`), because `MuseumPanels.tsx` uses controlled `<Dialog open={...}>` without `<DialogTrigger>` or explicit `onCloseAutoFocus` focus return.
4. **Color Contrast Violation (P2):** `.museum-tools button.is-active` renders `--gold-400` (`oklch(0.73 0.075 78)`) over `rgb(55, 80, 69)` at `11px` — measured contrast **3.63:1** (fails WCAG AA 4.5:1 for normal text).
5. **Mobile Touch Targets Below 44×44px (P2):** On `390×844`, **14 interactive targets** in Map modal and **6–8 targets** in Welcome/Artifact views fail the 44×44px minimum: `.floorplan__room` pins are **36×36px** (and have no visible labels!), header tool buttons are **40×44px**, `.artifact-notice__nav .button` are **40px tall**, `.text-button` is **40px tall**, and 3D `<Html>` hotspots scale down to **24–38px tall**.
6. **Mobile Controls Inaccessible & Overlapping (P1 — `E5`):**
   - `.guided-next` directly overlaps `.room-intro` by **19,032 px²**, blocking *"Enter the Collection Walk"* (`12-mobile-guided-overlap.png`).
   - `.museum-tools button:nth-child(4)` hides Sound on `<=700px`, and Sound is absent from `SettingsPanel` — making ambient sound unreachable on mobile.
   - `15-mobile-2d-mode.png`: `.accessible-header .button` sets `font-size: 0` on mobile, leaving an unlabeled cube icon for *"Return to 3D"*.
7. **2D Mode Content & Feature Parity Gaps (P1):** `AccessibleMuseum.tsx` lacks the 41-year timeline, 10 thematic collections, `evidenceStatus`/sources/limitations, audio narration (`speechSynthesis`), reduced-motion toggle, and reset-progress confirmation dialog (clicking *"Reset visit"* wipes progress immediately with no confirmation).
8. **Positive Checks:** Skip link (`.skip-link`) is the first Tab stop (`Switch to accessible 2D museum`), visible `:focus-visible` gold outlines work, zero missing accessible names (`missingNames: []`), and zero horizontal overflow (`horizontalOverflowPx: 0`) on desktop and mobile.

---

## 7. Content & Evidence Audit

Reviewed all 6 exhibits in `app/src/data/artifacts.ts`, `app/src/data/catalog.ts`, and `app/src/data/rooms.ts`:

| Exhibit | Year | Evidence Status | Historical Accuracy & Source Verification | Gaps Found |
|---|---|---|---|---|
| `personal-interface` | 2007 | `VERIFIED HISTORY` | Date (Jan 9, 2007 announcement) & Apple Newsroom URL accurate; `limitations` honestly notes promotional source. | Missing structured *original challenge*, *risks/ethics*, *related exhibits*; **not rendered in UI**. |
| `genome-editors` | 2012 | `VERIFIED HISTORY` | Date & Jinek et al. 2012 PMC URL (`PMC6286148`) accurate; `limitations` clearly distinguishes mechanism vs clinical approval. | Missing dedicated *risks/ethics*, *original challenge*, *related exhibits*; lead author Martin Jinek not named; **not rendered in UI**. |
| `pluto-encounter` | 2015 | `VERIFIED HISTORY` | Date (14 July 2015) & NASA URL accurate; distance ("billions of kilometres", ~4.8B km) accurate. | Missing *original challenge*, *risks/ethics*, *related exhibits*; **not rendered in UI**. |
| `learning-machine` | 2016 | `VERIFIED HISTORY` | Date (March 2016) & Lee Sedol Game 4 victory accurate; `limitations` honestly notes developer blog source. | Recommend adding peer-reviewed Silver et al. (*Nature* 2016) alongside blog; missing structured fields; **not rendered in UI**. |
| `golden-eye` | 2022 | `VERIFIED HISTORY` | Date (July 2022 first images) & NASA JWST URL accurate. | Recommend naming partner agencies (NASA/ESA/CSA); missing structured fields; **not rendered in UI**. |
| `ocean-commons` | 2035 | `SPECULATIVE FUTURE` | Appropriately has `speculative: true`, `sources: []` (zero fabricated citations!), and honest fictional disclaimer. | **Zone mismatch nuance:** Year `2035` falls in `research-and-scenarios` (2027–2036), while status is `SPECULATIVE FUTURE` (typically 2037–2046). Clarify or move to 2037–2046. |

Additional Content/Catalog Discrepancies:
- `rooms.ts:65` (Forum description) states *"the **six** completed challenges"*, contradicting the **5** challenge slots in `catalog.ts` and Master Prompt Section 8E.
- `catalog.ts` marks all 10 `thematicCollections` as `status: 'represented'`, yet **5 of 10** (`water-food`, `energy-materials`, `cities`, `education`, `cooperation`) have `artifactIds: []` and none of the 10 are rendered in UI.

---

## 8. Competition Compliance Mapping

| Competition Requirement | Official Brief Available? | Requirement-to-Test Mapping | Status |
|---|---|---|---|
| Core Museum (Master Directive 21 sections) | Yes (`MASTER_PROMPT.md`) | `acceptance.mjs` Suites A–E + `audit-metrics.mjs` | **IN PROGRESS (see Issue Register)** |
| Separate Specification (`HUMANITY_2046_Specification_No_Project_Tree.md`) | **NO (Absent)** | Cannot verify unprovided requirements | **BLOCKED — awaiting Director** |
| Critical Thinking Laboratory | **NO (Only high-level Master Prompt Sec. 13)** | No UI/module implemented yet; `challengeSlots` all `awaiting-official-brief` | **BLOCKED — awaiting official statement** |
| Digital Sobriety Observatory | **NO (Only high-level Master Prompt Sec. 13)** | No in-app browser performance observatory UI yet; real QA baseline measured externally | **BLOCKED — awaiting official statement** |
| 5 Challenge Slots (`gallery-01`..`gallery-05`) | **NO (Absent)** | Verified thresholds do NOT falsely claim challenge completion (`C2`, `06-desktop-gallery-modal.png`) | **BLOCKED — awaiting official briefs** |

---

## 9. Security, Privacy & Licensing Audit

- **Secrets / Unsafe Rendering:** Zero exposed API keys, tokens, `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or unreviewed third-party runtime scripts found in `app/src/` or `app/index.html`.
- **Privacy & Storage:** Zero PII collected, zero account walls, zero external telemetry/analytics. Only local visit preferences/progress stored in `localStorage` under `memory-of-tomorrow-v1` (sanitized on restore in `museumStore.ts:140-153`).
- **Vulnerable Dependencies (`npm audit`):** **20 vulnerabilities** (1 critical, 12 high, 6 moderate, 1 low). Production dependencies (`npm audit --omit=dev`) contain **3 vulnerabilities**: `cross-spawn` (Critical, Windows command injection), `lodash` (High, prototype pollution / code injection), and `zod` (High, memory exhaustion) — **all 3 pulled in by unused scaffolded dependencies** (`recharts`/`zod`). Dev dependencies include `vite`, `postcss`, `rollup`, `minimatch`, `flatted`, `js-yaml`, `picomatch`, `brace-expansion`.
- **Asset Provenance & Licensing Gaps:**
  - `app/blender/exports/manifest.json` lacks required Contract v1/v2 metadata: `sha256`, `bounds`, `triangles`, `materials`, `textureSizes`, `fileBytes`, `license`, and `limitations`.
  - `app/public/models/olive/` bundles `THREE-LICENSE.txt` (Three.js MIT license), but `receipt.json` (`itemId: 01-L1-0359`, `"橄榄树（打捞复用）"`) contains **no explicit asset license or attribution statement** for the 3D olive tree model itself.

---

## 10. Prioritized Issue Register

*(Note: Per ADR-011, CODEX owns engine/integration/data/content research, CLAUDE owns Blender/3D assets/sculptures/trees, ANTIGRAVITY owns UI/UX/CSS.)*

| ID | Sev | Component | Owner | Summary | Status |
|---|---|---|---|---|---|
| **QA-001** | **P1** | `app/src/App.tsx` / `MuseumCanvas.tsx` / `MuseumScene.tsx` | **CODEX** | **Uncaught React DOM `NotFoundError: removeChild` on 3D→2D unmount.** Repro: Enter 3D → Access → toggle *"Accessible 2D museum"* (or trigger 404 GLB fallback). Expected: Clean unmount of Canvas and `<Html>` portals with 0 page errors. Actual: Throws `NotFoundError: Failed to execute 'removeChild' on 'Node'` (`acceptance.mjs` `E8`, `audit-metrics.mjs` mobile log). Rec: Fix `@react-three/drei` `<Html>` portal cleanup / defer Canvas unmount or guard portal root teardown in React 19. | OPEN |
| **QA-002** | **P1** | `app/public/models/olive/loader.mjs` & `OliveTrees.tsx` | **CLAUDE** | **All 8 biophilic olive trees fail to load in production preview (`TypeError: Failed to fetch`).** Repro: Load `vite preview` Central Hall (`E7`, `01`, `02`, `07`). Expected: Olive trees render inside planters. Actual: `loader.mjs:8` pipes `data.json.gz` (already gunzipped by HTTP `Content-Encoding: gzip`) through `DecompressionStream('gzip')`, failing silently to empty pots. Rec: Store uncompressed or `.bin` / `.glb` assets (avoid double-gzip `.gz` extension on static hosts) and convert 8 clones to `InstancedMesh` scoped by room. | OPEN |
| **QA-003** | **P1** | `app/src/components/MuseumPanels.tsx` & `AccessibleMuseum.tsx` | **ANTIGRAVITY** | **41 annual markers, 3 chronological zones & 10 thematic collections not wired in UI.** Repro: Open Timeline (`E2`, `09-desktop-timeline-modal.png`) or 2D mode. Expected: All 41 directly selectable years (`2006–2046`) with 3 zones + empty states + 10 thematic collections from `catalog.ts`. Actual: Only 8 legacy timeline items; 0 thematic collections shown. Rec: Consume `annualMarkers`, `thematicCollections`, `selectedYear`, and `selectYear` in both 3D panels and 2D mode (UI-001). | OPEN |
| **QA-004** | **P1** | `app/src/components/MuseumPanels.tsx` & `AccessibleMuseum.tsx` | **ANTIGRAVITY** | **`evidenceStatus`, primary `sources`, and `limitations` not rendered in 3D or 2D UI.** Repro: Open any artifact (`E3`, `04-desktop-artifact-notice.png`). Expected: Visible evidence badge (`VERIFIED HISTORY` / `SPECULATIVE FUTURE`), clickable external source links (`rel="noopener noreferrer"`), and limitations note. Actual: None rendered. Rec: Render all three fields in `ArtifactNotice` and `AccessibleMuseum`. | OPEN |
| **QA-005** | **P1** | `app/src/components/MuseumInterface.tsx`, `index.html`, `vite.config.ts` | **ANTIGRAVITY** *(manifest/html: CODEX)* | **Legacy branding ("The Memory of Tomorrow") instead of HUMANITY 2046.** Repro: Load `/` (`E1`, `01-desktop-welcome.png`). Expected: Clear *"HUMANITY 2046 — The Living Museum of Humanity's Achievements"* identity. Actual: Header, welcome, title, and PWA manifest still say *"The Memory of Tomorrow"*. Rec: Align branding across UI (ANTIGRAVITY) and `index.html` / `vite.config.ts` (CODEX). | OPEN |
| **QA-006** | **P1** | `app/src/index.css` & `MuseumInterface.tsx` | **ANTIGRAVITY** | **Mobile Guided suggestion bar overlaps `.room-intro` by 19,032 px², blocking navigation.** Repro: 390×844 → Enter → Access → enable Guided suggestions (`E5`, `12-mobile-guided-overlap.png`). Expected: Non-overlapping stacked controls. Actual: `.guided-next` covers *"Enter the Collection Walk"*. Rec: Stack `.guided-next` above `.room-intro` or relocate to top below header on `<=700px`. | OPEN |
| **QA-007** | **P1** | `app/src/components/MuseumPanels.tsx` (lines 204, 226) | **ANTIGRAVITY** | **`ArtifactNotice` fails to close on `Escape` when opened from Collection modal + ESLint error.** Repro: Open Collection → click *"The Personal Interface"* → press `Escape` (`E6`). Expected: Notice closes and restores focus. Actual: Focus drops to `BODY`; `Escape` does nothing. Also `MuseumPanels.tsx:204` has `react-hooks/set-state-in-effect` ESLint error. Rec: Add `window` `keydown` Escape listener, manage focus cleanly, and reset `speaking` via key/callback instead of synchronous `setState` in `useEffect`. | OPEN |
| **QA-008** | **P1** | `app/src/components/AccessibleMuseum.tsx` & `App.tsx` | **ANTIGRAVITY** *(coord. w/ CODEX)* | **Nested `<main>` landmark & 2D feature parity gaps.** Repro: Load `/?mode=2d` (`E4`). Expected: Exactly one `<main>` landmark and equivalent essential features. Actual: 2 nested `<main>` elements; 2D mode lacks reset confirmation, audio notice, reduced-motion control, timeline, and sources. Rec: Change `AccessibleMuseum`'s `<main>` to `<div className="accessible-main">` (or make `App.tsx` wrapper a `<div>`), and restore 2D parity + reset confirmation. | OPEN |
| **QA-009** | **P1** | `app/public/models/architecture/*.glb` & `KineticSculptures.tsx` | **CLAUDE** | **Severe 3D geometry intersections & detached floating meshes.** Repro: Inspect `01`, `02`, `03`, `05`, `07`. Expected: Clean architectural joints, grounded artifacts, cohesive foliage. Actual: Central Hall bronze lintels pierce columns; Gallery 01 curved ribs pierce the central dais & benches; Forum planters clip into benches; `PossibilityTree` leaves float detached from branches; `pluto-encounter` floats above its pedestal. Rec: Repair meshes/anchors in portable `build_museum.py` and re-export validated GLBs. | OPEN |
| **QA-010** | **P1** | `app/src/museum/MuseumScene.tsx` | **CODEX** *(coord. w/ CLAUDE)* | **Empty sky/void visible through Central Hall doorways when destination rooms are unmounted.** Repro: Inspect `01-desktop-welcome.png`, `02-desktop-central-hall.png`. Expected: Architectural depth or framed portals through Hall doorways. Actual: Unmounted adjacent rooms expose bare pale fog and ground edge through open archways. Rec: Add lightweight architectural vestibule/portal backing in `central-hall.glb` (CLAUDE) or mount lightweight LOD doorway shells (CODEX). | OPEN |
| **QA-011** | **P1** | `app/src/components/ui/*.tsx` (7 files) | **ANTIGRAVITY** | **8 remaining ESLint errors in unused `components/ui/` files break `npm run lint`.** Repro: `npm run lint`. Expected: 0 lint errors. Actual: 7 `react-refresh/only-export-components` errors + 1 `react-hooks/purity` (`Math.random` in `sidebar.tsx:611`). Rec: Remove unused scaffolded shadcn files (only `dialog.tsx` is imported) or extract variant constants and replace `Math.random()`. | OPEN |
| **QA-012** | **P2** | `app/vite.config.ts` & `MuseumCanvas.tsx` | **CODEX** | **`MuseumCanvas` bundle is 1,240.20 kB (354.70 kB gzip) — triggers Vite chunk warning.** Repro: `npm run build`. Expected: Split vendor/postprocessing chunks and trim unused dependencies. Actual: Monolithic 1.24 MB chunk bundles Three.js + drei + postprocessing + gsap. Rec: Configure `manualChunks`, lazy-load `EffectComposer`, and audit/remove unused `package.json` dependencies. | OPEN |
| **QA-013** | **P2** | `app/src/index.css` & `MuseumPanels.tsx` | **ANTIGRAVITY** | **Mobile Map modal hides all room labels & shrinks pins to 36×36px; 6–14 touch targets <44px.** Repro: 390×844 → open Map (`14-mobile-map-modal.png`). Expected: Readable labels and `>=44×44px` tap targets. Actual: 8 unlabeled 36×36px circles; header icons 40×44px; `Return to 3D` uses `font-size: 0` unlabeled cube icon on mobile (`15-mobile-2d-mode.png`). Rec: Keep compact labels or accessible legend/list on mobile and enforce `min-width/min-height: 44px`. | OPEN |
| **QA-014** | **P2** | `app/src/index.css` & `MuseumInterface.tsx` | **ANTIGRAVITY** | **Active header tool button fails WCAG AA contrast (3.63:1) & Sound unreachable on mobile.** Repro: Open Map (`audit-metrics.mjs` `desktop-map-modal`); check 390×844 header + Access modal. Expected: `>=4.5:1` contrast and mobile access to all controls. Actual: `--gold-400` on `rgb(55,80,69)` at 11px = **3.63:1**; Sound hidden on `<=700px` and absent from `SettingsPanel`. Rec: Brighten active text token to `#E8D4A8` (>7:1) and add Sound toggle to `SettingsPanel`. | OPEN |
| **QA-015** | **P2** | `app/src/components/MuseumPanels.tsx` | **ANTIGRAVITY** | **Radix modal dialogs do not restore focus to trigger button on Escape.** Repro: Focus `Map` button → open Map → press `Escape` (`keyboardAudit.mapDialogRestoresFocusOnEscape: false`). Expected: Focus returns to `Map` trigger button. Actual: Focus lost because `<Dialog open>` has no `<DialogTrigger>` or `onCloseAutoFocus` restore ref. Rec: Store opener ref before `openPanel` and restore focus in `onCloseAutoFocus`. | OPEN |
| **QA-016** | **P2** | `app/src/museum/MuseumScene.tsx` & `blender/scripts/build_museum.py` | **CLAUDE / CODEX** | **High draw calls in Collection Walk (290 calls), clipped `2007` label, blown-out artifact light, and flat untextured materials.** Repro: Enter Collection Walk (`03`, `04`, `audit-metrics.mjs`). Expected: Batched geometry (<100–150 draw calls), framed labels, balanced PBR materials/lighting. Actual: 290 draw calls, `2007` label clipped left (`"nterface"`), `pointLight` intensity 18 blows out screen, 0 textures across all 5 GLBs. Rec: Merge static meshes by material, add baked AO/PBR textures, tune camera FOV/position & artifact spotlight intensity. | OPEN |
| **QA-017** | **P2** | `app/src/museum/MuseumScene.tsx` & `MuseumCanvas.tsx` | **CODEX** | **WebGL failure recovery gives no visitor explanation & continuous idle rendering burns GPU.** Repro: Disable WebGL (`16-desktop-webgl-fallback.png`) or sit idle in 3D with a modal open. Expected: Brief banner explaining 2D fallback (preventing silent bounce if clicking *Return to 3D*) and paused/throttled rendering when idle/occluded. Actual: Silent switch to 2D; `frameloop="always"` renders continuously at 55–60 FPS even behind full modals. Rec: Add fallback notice state and evaluate on-demand/paused rendering while modals are open. | OPEN |
| **QA-018** | **P2** | `app/package.json` & `package-lock.json` | **CODEX** | **20 npm audit vulnerabilities (3 prod: 1 critical `cross-spawn`, 2 high `lodash`/`zod`) from unused dependencies.** Repro: `npm audit --omit=dev`. Expected: Clean minimal production dependency tree. Actual: Unused scaffolded libraries (`recharts`, `zod`, `react-router`, etc.) introduce 3 production CVEs and 17 dev CVEs. Rec: Prune unused dependencies and patch remaining toolchain versions via CODEX lockfile review. | OPEN |
| **QA-019** | **P2** | `app/blender/exports/manifest.json` & `public/models/olive/receipt.json` | **CLAUDE** | **Missing asset license/provenance and Contract v1/v2 metadata.** Repro: Inspect `manifest.json` and `olive/receipt.json`. Expected: SHA, bounds, triangles, materials, texture sizes, bytes, explicit license/attribution, anchors, limitations. Actual: `manifest.json` only has coordinates; `olive/` only includes Three.js MIT license, not the olive model's own license. Rec: Generate complete manifest metadata and document explicit olive model license/rights. | OPEN |
| **QA-020** | **P2** | `app/src/data/rooms.ts` & `artifacts.ts` | **CODEX** | **Content & catalog inconsistencies (Forum says "six completed challenges"; `ocean-commons` 2035 zone alignment; missing Sec. 11 fields).** Repro: Inspect `rooms.ts:65` and `artifacts.ts`. Expected: Accurate challenge count (5), clear zone/status alignment, and structured challenge/risks/related fields. Actual: Forum copy says *"six completed challenges"*; `ocean-commons` (2035) sits in `research-and-scenarios` zone with `SPECULATIVE FUTURE` status; exhibits lack dedicated `originalChallenge`, `risksAndEthics`, `relatedIds` fields. Rec: Correct Forum copy to 5, align `ocean-commons` year/explanation, and extend exhibit schema when ready. | OPEN |
| **QA-021** | **P3** | `app/src/index.css` (`10-desktop-2d-mode.png`, `13-mobile-artifact-notice.png`) | **ANTIGRAVITY** | **2D mode footer leaves empty ivory gap below on tall screens; mobile artifact sheet hides 3D model.** Repro: Inspect `10-desktop-2d-mode.png` and `13-mobile-artifact-notice.png`. Expected: Sticky-bottom footer (`min-height: 100dvh` flex column) and balanced mobile artifact framing. Actual: Empty ivory strip beneath dark footer; mobile drawer hides 85% of artifact + duplicates floating 3D title. Rec: Make `.accessible-museum` a flex column (`main { flex: 1 }`), hide active `<Html>` marker while notice is open on mobile, and reduce initial mobile sheet height. | OPEN |
| **QA-022** | **P3** | `app/src/museum/KineticSculptures.tsx` | **CLAUDE** *(Three.js r187)* | **`THREE.Clock` deprecation warning in console & 41-node sculpture scaling pending.** Repro: Load 3D Hall (`audit-metrics.mjs` consoleWarnings). Expected: Clean console and Hall-proportioned 41-marker timeline sculpture. Actual: `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` (from R3F/drei `clock`); sculpture still renders 8 nodes (expanding naively to 41 would reach ~18 m tall). Rec: Redesign 41-node sculpture proportions under CL-001; track R3F `THREE.Timer` update upstream. | OPEN |

---

## 11. Reproducibility Instructions

From `app/` (after `npm ci` and `npm run build`):

```bash
# 1. Static checks
npx tsc -b
npm run build
npm run lint

# 2. Automated browser acceptance suite (port 5176, strictPort)
node --test tests/acceptance.mjs

# 3. Performance, network, accessibility & visual screenshot capture
node tests/audit-metrics.mjs
```
