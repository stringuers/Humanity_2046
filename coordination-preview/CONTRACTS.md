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
