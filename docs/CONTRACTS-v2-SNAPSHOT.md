# HUMANITY 2046 — Contract v1 (existing implementation)
Writer: CODEX. Status: baseline interfaces frozen; complete product specification pending.

## Runtime and source of truth
Retain app/ React 19, TypeScript 5.9, Vite 7, Three.js, React Three Fiber 9, drei 10, Zustand 5 and GSAP as declared in app/package.json and package-lock.json. Do not upgrade independently. No new dependencies approved. Commands run from app/. Existing scripts: dev, build, lint, preview. No automated test script currently exists.

## Ownership (repository-relative)
CODEX: app/src/engine/**, app/src/store/**, app/src/types/**, app/src/data/**, app/src/App.tsx, app/src/main.tsx, app/src/museum/MuseumScene.tsx, app/src/hooks/useReducedMotion.ts, app/src/hooks/useAmbientSound.ts, manifests/lockfiles/configuration and root coordination infrastructure.
CLAUDE: app/blender/**, app/public/models/**, app/src/museum/KineticSculptures.tsx, app/src/museum/OliveTrees.tsx, design_assets/**. Changes to integration transforms in MuseumScene.tsx must be requested from CODEX.
ANTIGRAVITY: app/src/components/**, app/src/pages/**, app/src/index.css, app/src/App.css, app/src/hooks/use-mobile.ts. Do not change engine or state APIs.
ANTIGRAVITY_CLI: app/tests/**, app/audits/**, app/playwright.config.ts (new paths allowed). Dependency or script changes require CODEX. All unlisted files require an ownership decision before edits. Ownership changes must update this contract before work.

## Scene and assets
MuseumCanvas mounts MuseumScene; no plugin scene registry exists yet. Request a registry before depending on one. Load models using import.meta.env.BASE_URL + models/... through useGLTF. Architecture modules: central-hall.glb, collection-walk.glb, gallery-module.glb, forum.glb; artifact module: artifacts/collection-artifacts.glb.
GLB runtime: meters, right-handed Y-up. Blender source is Z-up; preserve normal glTF export conversion (Blender x,y,z maps to runtime x,z,-y). Do not double-convert. Inspect app/blender/exports/manifest.json: gallery positions there are explicitly Blender-space; app/src/data/rooms.ts is runtime-space. Preserve existing model origin/transforms and object names until a reviewed migration.
Artifact ancestor hotspot names: HOTSPOT_ARTIFACT_2007, _2012, _2015, _2016, _2022, _2035. Mapped respectively to personal-interface, genome-editors, pluto-encounter, learning-machine, golden-eye, ocean-commons. Export metadata must include SHA/version, bounds, triangles, materials, texture sizes, file bytes, source/license, anchors and limitations. Do not claim historical accuracy for speculative exhibits.

## Navigation, content and progression
Canonical types: app/src/types/museum.ts. RoomId: hall, collection, gallery-01 through gallery-05, forum. Room records and camera/target world-space anchors: app/src/data/rooms.ts. Artifact schema/content: app/src/types/museum.ts and app/src/data/artifacts.ts. Extend through reviewed additions, not parallel models.
Consume useMuseumStore from app/src/store/museumStore.ts. Actions: travel(room), openArtifact(id), closeArtifact(), openPanel(panel, optionalGallery), closePanel(), surveyGallery(id), setEntered(), toggleGuided(), toggleReducedMotion(), toggleMode2d(), toggleSound(), setSceneReady(boolean), resetProgress(). Panel IDs: map, collection, settings, timeline, gallery or null. Travel clears selection/panels; opening an artifact moves to collection. Progress is viewed artifacts + surveyed galleries (11 total), not completed challenges. Existing persistence key: memory-of-tomorrow-v1. Do not change it or its schema silently.
Gallery challenge briefs, completion events and challenge registration are UNDEFINED pending complete specification. Surveying a threshold must never be represented as solving a challenge. Request an approved challenge API before implementation.

## Design and accessibility
Warm Living Archive: existing ivory/forest/gold/stone CSS tokens in app/src/index.css. Fonts: Cormorant Garamond and Manrope. Preserve token names; proposals go to CODEX before shared changes. UI consumes canonical store and data.
Preserve keyboard access, visible focus, 2D access and WebGL fallback. useEffectiveReducedMotion combines OS preference and stored preference. Sound is opt-in by default. QA must validate focus restoration/trapping, text contrast, mobile layout and reduced-motion behavior; existing implementation is not certification.

## Readiness and observation
sceneReady is store state; existing window.__SCENE_READY__, __seek and __MUSEUM_METRICS__ are diagnostic hooks, not proof of quality. Capture parameter is diagnostic only. Browser validation must include ordinary runtime and failure paths. No performance budgets or competition criteria are approved without the missing specification.

# Contract v2 — additive implementation handoff
Effective immediately; v1 APIs remain supported. Detailed audit: integration workspace docs/IMPLEMENTATION-AUDIT.md.

## Source authority
Use the 21-section Master Directive supplied by the director in the current Codex conversation for the initial slice. SPECIFICATION.md is absent; MASTER_PROMPT.md is a 56-byte shell command. Do not claim those documents were read. Director is asked to provide the actual specification. Audits and work explicitly described in the supplied directive are authorized; exact official challenge compliance remains blocked.

## New canonical catalog (CODEX writes)
app/src/data/catalog.ts will export annualMarkers (exactly 41 records for 2006–2046), thematicCollections (10 records) and challengeSlots (5 records). app/src/types/museum.ts will add EvidenceStatus, TimelineZone, AnnualMarker, ThematicCollection and ChallengeSlot. AnnualMarker fields: year, zone, artifactIds. Zones: documented-period (2006–2026), research-and-scenarios (2027–2036), speculative-horizon (2037–2046). A period label does not verify a claim. Years with no exhibits remain empty; never invent one.
EvidenceStatus literals: VERIFIED HISTORY, CURRENT RESEARCH, PLAUSIBLE SCENARIO, SPECULATIVE FUTURE, UNRESOLVED. Artifact evidence fields are additive/optional until source review; absence means UNRESOLVED. Existing speculative Boolean remains supported; sources must directly support each historical claim.
ThematicCollection: id, title, artifactIds, status (represented or implemented). Ten records represent the director's list; represented is not a claim of a finished gallery. Existing five gallery-0N RoomIds remain CHALLENGE slots, not thematic collections. No new physical rooms without approved anchors.
ChallengeSlot: id, roomId, status awaiting-official-brief, officialStatement null. These slots are not completeable. Critical Thinking Laboratory / Digital Sobriety Observatory exact mechanics and official mapping await specification. No fake completion percentages or confidence scores. CODEX owns app/src/data/**, content/source research and challenge registration/completion contracts. ANTIGRAVITY owns integrated challenge UI only after contract approval. CLAUDE owns corresponding visual assets. QA validates exact supplied briefs independently.

## State additions
selectedYear: number | null and selectYear(year: number): void. Valid integer years only, 2006–2046. Selecting a year travels to collection, clears artifact/panel selection and records selectedYear, but does not create an achievement or award discovery credit. UI consumes annualMarkers and selectedYear to show the actual empty/archive state. Camera remains the collection anchor unless an actual exhibit is selected.
setMode2d(enabled: boolean): void is idempotent and clears scene readiness and overlays. toggleMode2d stays supported for explicit user toggles. Engine failure handlers MUST use setMode2d(true). ?mode=2d provides a direct lightweight entry; 2D unmounts Canvas. No extra framework/state dependencies.

## Existing timeline compatibility
Keep timelineYears export from artifacts.ts as the legacy 3D sculpture scaffold for now. UI must consume annualMarkers for all 41 selectable years; CLAUDE adapts sculpture layout before switching its data to 41 entries. Do not expand the old index-based vertical layout without resizing it.

## Loading and ports
CODEX owns lazy renderer import, independently suspended destination assets and loading/failure recovery. Keep original world transforms and public paths. No automatic gallery preloads. Shared GLTF cache may remain until page unload; do not dispose shared resources while cached consumers exist. Ports: CODEX 5173, CLAUDE 5174, ANTIGRAVITY 5175, QA 5176, all strictPort.

## Lint and acceptance ownership
2 MuseumBoundary unused-parameter errors: CODEX. 9 UI findings: ANTIGRAVITY (MuseumPanels set-state-in-effect; sidebar purity; seven fast-refresh export errors). Fix root causes; do not disable rules globally. QA independently reruns lint/build and files regressions. Existing manifests/lockfile remain CODEX-exclusive; no new dependency has been approved.

## Source update and implemented API
MASTER_PROMPT.md now contains the full 21-section directive. It changed during Codex work; the overwrite guard preserved it and CODEX read it completely. The earlier shell-command placeholder observation is historical. SPECIFICATION.md and official statements remain absent. Proceed with explicitly assigned directive tasks; do not invent missing requirements.
The v2 catalog, selectedYear/selectYear and setMode2d APIs are implemented. Artifact optional fields evidenceStatus, sources[{title,url}] and limitations are populated for the six existing exhibits. UI-001 must render these in both modes; no claim of UI integration yet. Direct lightweight entry is ?mode=2d.
Worker startup: read the current shared documents; check own branch and clean status. If still at cb9fc55 with no work, merge the current integration branch into YOUR branch with git merge --ff-only integration from your OWN worktree. If diverged/dirty, preserve work and request integration guidance. Never edit another worktree or merge into integration yourself.
