# HUMANITY 2046 implementation audit — 2026-12-03

Source: complete 21-section Master Directive supplied in the current conversation. The named full specification is NOT present on disk. Desktop MASTER_PROMPT.md contains only a shell command, not the directive. Official competition statements are missing. No claim of reading those files or competition compliance is made.

## Retain
Existing React 19 / Vite / TypeScript / R3F / Zustand / GSAP stack, working room anchors, modular GLBs, fonts/design tokens, narrative, click-to-explore navigation and existing 2D collection. Preserve baseline cb9fc55. Do not add worktrees or migrate frameworks.

## Observed gaps
- Collection data has 6 exhibits and 8 timeline entries, not 41 annual markers. There are 5 unimplemented challenge thresholds, not 10 thematic collections. The two are separate concepts.
- Historical exhibits have no source URLs, five evidence statuses or structured limitations. Speculation is labeled, but one Boolean is insufficient for research/scenarios/unresolved.
- No typed thematic or challenge registry, official challenge implementation, validated completion API or browser history integration exists.
- App eagerly imports the renderer and hides it in 2D; Canvas remains mounted and model preloads execute on module import. All architecture loads inside one Suspense boundary, so one missing module prevents the scene from appearing.
- MuseumBoundary toggles a Boolean after an error, potentially reversing a previously selected fallback. It wraps UI and Canvas together; error recovery hides both. Two unused parameters cause engine lint errors.
- All gallery clones and distant spaces render at once; materials lack textures/baked illumination. Camera tween uses a direct interpolated path with no collision avoidance or tween cleanup. These require browser/asset inspection before a redesign.
- Timeline sculpture places nodes at index * 0.43 vertical spacing. Blindly expanding its imported array from 8 to 41 would make it approximately 18 m tall. Preserve legacy sculpture data until CLAUDE adapts the layout.
- Blender executable is installed, but no Blender MCP connector is exposed. build_museum.py hardcodes /mnt/agents/output/app; CLAUDE must make its own script portable before regenerating assets. Do not execute it against the current scene unchanged.
- 9 UI-owned + 2 core-owned existing lint errors. No test runner script. A 1536.07 kB minified / 449.49 kB gzip JS bundle warns at build time; this is not an FPS measurement.

## GLB structural inspection (file headers and JSON, not rendered visual QA)
| Module | Bytes | Triangles | Nodes | Materials |
|---|---:|---:|---:|---:|
| Central Hall | 1377072 | 44036 | 111 | 5 |
| Collection Walk | 276432 | 5076 | 35 | 5 |
| Forum | 316184 | 11016 | 12 | 5 |
| Gallery module | 221476 | 7764 | 16 | 5 |
| Collection artifacts | 488368 | 14976 | 82 | 9 |
All five are glTF 2, have no embedded image entries and require no compression extensions. Combined files: 2679532 bytes (before gallery instantiation). Artifact names match six current runtime IDs through the existing year mapping. Walk hotspots use ordinal IDs and must not be treated as artifact IDs. This is structural inspection, not full glTF validation or license verification.

## First Codex implementation slice
1. Publish Contract v2 with exact additive types and exclusive tasks, keeping existing APIs compatible.
2. Lazy-load the renderer, unmount it in 2D, provide a direct ?mode=2d entry and idempotent failure fallback; fix core lint errors.
3. Add a separate 41-marker catalog, 10 thematic collection records, 5 inactive official-challenge slots and five evidence types. Keep the existing physical timeline scaffold stable pending CLAUDE adaptation.
4. Stop global model preloads; split architecture into independently suspended modules. Keep current spatial transforms and visuals while loading only destination modules after entry.
5. Validate types/build, engine lint, state/contracts, real browser entry/navigation/fallback and bundle output. Publish actual commit and results to coordination.

## Parallel assignments
CLAUDE: Central Hall visual audit, portable modeling scripts, asset metadata/license provenance, 41-marker architectural layout, independent modules and optimization. No engine edits.
ANTIGRAVITY: 9 UI lint issues; HUMANITY 2046 welcome branding; 41-marker selectable timeline with evidence zones, 10 thematic collection navigation, full 2D parity, dialogs/mobile/reduced motion. Consume catalog and store APIs, no engine edits.
ANTIGRAVITY_CLI: executable independent journey/failure/accessibility tests, measured network and runtime budgets on stated hardware; no production fixes.
CODEX: state/navigation, registries, content schema and source verification, core reliability and loading, dependency approvals, integration and competition completion validation. Official challenge mechanics remain blocked on official briefs.

## Performance strategy
Separate lightweight collection/UI from WebGL imports first. Measure entry chunk, renderer chunk and cold network asset transfer; do not hide a total-cost regression by splitting filenames. Load modules by room, keep Hall available as orientation, remove unconditional preloads. Prefer actual suspension/unmounting over hiding a live canvas. Verify 2D requests no WebGL modules or GLBs. Investigate rendering quality/instancing and postprocessing only after independent measurements. Targets from supplied directive: desktop 60 FPS, mobile 30 FPS and essential 3D assets <=10 MB; targets are not measured achievements.

References consulted: React Suspense https://react.dev/reference/react/Suspense and R3F performance guidance https://r3f.docs.pmnd.rs/advanced/scaling-performance .

## Implemented milestone and actual validation
- Added lazy Canvas import and actual unmount in 2D; ?mode=2d overrides a saved immersive preference. Error boundary and WebGL context-loss handler set fallback idempotently. UI remains outside the Canvas error boundary.
- Removed unconditional model preloads and all-model service-worker precaching. Destination geometry/artifacts mount on navigation; Hall remains available as orientation. Shared GLTF primitives opt out of automatic disposal to preserve cached models. Camera tweens clean up on navigation/unmount. Reduced motion uses demand rendering; readiness requests its initial frames explicitly.
- Added canonical annualMarkers (41), thematicCollections (10), challengeSlots (5 inactive), typed evidence categories and selectedYear/selectYear. This is an engine/data handoff: UI has NOT yet connected the complete annual/thematic navigation and physical sculpture still uses its 8-node scaffold.
- Added primary source links and explicit source limitations to 5 historical exhibits; fictional Ocean Commons has SPECULATIVE FUTURE and no fabricated source. These additive fields still need rendering in both UI modes under UI-001.
- Sanitized persisted IDs, duplicates and preferences; invalid runtime year/room/artifact inputs do not award progress. Existing storage key and historical progress semantics retained.

Checks on 2026-12-03: TypeScript and Vite production build PASS. Core changed-file ESLint PASS. Full ESLint: 9 pre-existing UI errors remain (11 baseline -> 9). Core assertions PASS for all 41 years/zone boundaries, unique themes, inactive challenge slots, corrupted persisted IDs/duplicates, direct-2D precedence, valid navigation, no progress for empty years, repeated exhibit discovery and idempotent fallback/readiness. The first assertion attempt used a Node fixture without window.localStorage and failed; corrected fixture then passed. This was a test fixture error, not a claimed browser result.

Production entry JS: 296.51 kB / 95.37 kB gzip; deferred renderer: 1240.20 kB / 354.70 kB gzip. Baseline entry was 1536.07 kB / 449.49 kB gzip. Immersive total JS remains approximately unchanged and the renderer still triggers Vite's chunk-size warning. Workbox precache estimate: 91.50 KiB across 5 entries, compared with 2948.72 KiB across 19 at baseline. Model caching is request-driven NetworkFirst with a 3-second cache fallback and up to 32 successful responses retained for 7 days. This is build output and static code inspection, not measured browser transfer or FPS.

Static generated-output assertions PASS: no renderer script in entry HTML; separate MuseumCanvas chunk exists; no GLB filenames in generated precache; visited-model runtime cache registered. Preview served HTTP 200 at 127.0.0.1:5173. Browser access host returned unavailable; no local Playwright installation was found. No fresh desktop/mobile screenshot, context-loss simulation, browser request trace, camera collision test or FPS claim is made. Kluster remains unavailable; the director explicitly authorized local checks.

Existing image review only: app/browser-desktop-fixed.png was inspected. It shows coherent ivory/forest/gold direction, but flat material response, small signage, a largely empty roof, sparse foliage and an oversized opaque welcome block. This is a prior baseline screenshot, NOT a screenshot of the current implementation. CLAUDE should refine architectural depth/materials/lighting; ANTIGRAVITY should refine branding and readable minimal overlays. Current loading changes may alter doorway views and camera transitions; independent rendered inspection is required before visual approval.

Next acceptance gates: workers consume the core commit in their own worktrees, wire catalog/evidence UI, adapt sculpture proportions, fix UI lint and validate actual desktop/mobile/asset-failure/reduced-motion paths. Complete specification and official competition briefs remain absent. Nothing here certifies the final product or competition compliance.

Source recovery: the director’s complete 21-section Master Directive has now been transcribed from this conversation into docs/MASTER_PROMPT_FROM_CHAT.md for review and shared-file restoration. The initial missing/placeholder observation above remains the audit history. This transcription does not replace or fabricate the separate specification.

Shared-source update: MASTER_PROMPT.md became complete during the task. The overwrite guard detected this change, preserved the shared file and CODEX read all 21 sections. The complete chat transcription remains a repository reference. SPECIFICATION.md is still absent.
