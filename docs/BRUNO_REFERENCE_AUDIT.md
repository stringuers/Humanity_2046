# Reference inspection — independent museum engineering

Reference: https://github.com/brunosimon/folio-2025, pinned commit `70764a94756cc4de564e493c8ba46c4b5fe03ed1`.
Separate sparse checkout: `/private/tmp/humanity-reference/folio-2025`. Sources, scripts and root documentation were checked out; large original artwork/resources are intentionally excluded. No dependency installation, upstream build, server, environment configuration or script execution was performed. The checkout will be made read-only after inspection.

## Inspected architecture and dependencies

`readme.md` describes ordered input → player pre-physics → physical vehicle → physics → player post-physics → view → world/interaction → rendering/monitoring updates. `sources/Game/Game.js` constructs these systems and loads intro resources separately from later world resources; it dynamically imports Rapier. `Inputs/Inputs.js` centralizes actions, input modes and category filters. `World/Areas/Area.js` separates authored references, zone bounds and frustum-conditioned updates. `Ticker.js` clamps elapsed deltas and offers ordered events; its simulation speed scaling and frame-count waits should not be copied into our fixed-step human controller. `Quality.js` chooses a coarse mobile level and emits quality changes; our implementation should also react to measured cost rather than copy UA-only assumptions.

The reference uses vanilla Three.js WebGPU/TSL, Rapier `^0.19.3`, Three.js `^0.187.0`, GSAP `^3.15.1`, Vite `^8.3.5`, camera-controls, Howler, Tweakpane, stats-gl and glTF Transform. It is not an R3F application. Preserve our React19/Fiber9/Vite7/WebGL architecture; do not paste its singleton, vehicle control or WebGPU imports into our application. No package migration is authorized by studying the reference.

`scripts/compress.js` uses child processes and image/glTF tools. It was inspected as text only. Its original-preserving asset pipeline is useful, but its commands and dependencies are not automatically approved for our project. Decoder delivery, skin preservation and visual comparison must be verified before adopting any compression.

## Licensing and identity

`license.md`: MIT License, Copyright (c) 2025 Bruno Simon; requires retaining its copyright/permission notice for copied software. `package.json` has a conflicting `license: ISC` field. Record this discrepancy, do not erase it or assume every asset has independent cleared provenance. This task adapts engineering principles through our own implementation. Do not import vehicles, palette artwork, logos, world layout, sounds, branding, authored models, shaders or text as museum identity. If a future change actually copies software, track exact source/provenance and retain the applicable notice before integration.

## Bounded study assignments

| Owner | Study only | Museum result |
|---|---|---|
| CODEX | Game/Ticker/Inputs/Physics/Player/View/InteractivePoints/Zones/Map/Quality/ResourcesLoader | Fixed-step human simulation, single camera rig, explicit input suspension, proximity, spatial map, streamed visuals and measured quality |
| CLAUDE | README Blender notes, References, Objects, World/Areas/Area, model/collision naming patterns, compression script as text | Original architectural modules, simple collision proxies, grounded skinned humanoid with Idle/Walk, metadata/anchors |
| KIMI | InteractivePoints, Zones, World/Areas/Area and UI/content separation | Source-backed proximity text, explicit interaction intent, world anchors and related-exhibit comparisons; no vehicle mechanics or portfolio content |
| ANTIGRAVITY | Map, Menu, Modals, Overlay, Inputs/InteractiveButtons, Inputs/Nipple, style/map and tooltips | Original architectural map, compact spatial HUD/touch affordances, accessible modal/input handoff, nine effects connected to runtime events |
| ANTIGRAVITY_CLI | README update order, Inputs/Physics/View, Quality/Rendering/Monitoring if present | Independent behavioral tests, visual evidence and real cost/latency reporting, no inferred GPU or mobile performance |

## Preserved design and acceptance

The HTML prototype defines connected parallel chronological domains and world-position time. The museum remains Warm Living Archive architecture with a visible human avatar. Normal time travel requires actual walking; direct accessible navigation is secondary. Exactly 41 annual markers, hysteresis, physical walls/columns and collision-aware trailing camera are required.

The nine approved effects remain: liquid cursor reveal, clip-path reveal, Genie Scroll, cinematic 3D flythrough, object click momentum, particle disintegration/reconstruction, 3D artifact flip, hyperspace transition, spatial cylinder carousel. Effects must not compete for player/camera transforms, conceal evidence or award discoveries by proximity. Reduced-motion and keyboard/touch alternatives remain required.

Photograph: not located in the supplied accessible sources; retain an explicit missing-input entry in every packet. Do not claim the photograph was distributed or matched. The existing HTML prototype is available at `~/Downloads/Open-Space-walkable-layout.html` and will be copied into the shared reference packet. No official challenge compliance is inferred from this engineering reference.
