# Continuous walking runtime — proposal for the new director directive

Status: reviewable contract; integration ownership confirmation pending. This document does not revoke active worker ownership. Existing assets, content, UI and QA contributions must be preserved. The latest user directive replaces camera-only chronological travel with visible human walking.

## Coordinates and simulation

- Runtime is right-handed, Y-up, meters. Flat-floor first gate: floor Y=0; human feet at Y=0; height approximately 1.75m; hidden collision radius 0.30m.
- Chronology is world X: 2006 at X=0, 2046 at X=120, spacing 3m per year. Exactly 41 markers, generated from the canonical catalog. Camera yaw does not affect the year.
- First three parallel domains have centerlines Z=-12,0,12, walkable half-width 4m. Connecting passages at X=0,30,60,90,120 cross the gaps. Movement outside the union of approved walkable surfaces is rejected. Lateral movement at fixed X preserves chronology.
- Stable year selection uses rounded X/3 with 0.15m hysteresis beyond the half-year boundary. Domain selection distinguishes galleries from connecting passages; do not flicker on boundary noise.
- Simulation owns position, velocity, grounding, heading and collision resolution in a pure module, stepped at a fixed rate with a bounded accumulator. Rendering reads mutable simulation state; React updates only meaningful year/domain/proximity/UI events.
- Simplified circle/AABB collision proxies represent columns, plinths and wall segments; subdivided motion prevents tunneling. Camera obstruction tests use the same proxy registry. Missing streamed artwork never removes floors or collision boundaries.

## Human and camera asset contracts

- CLAUDE owns the visible rigged human and animated GLB: proposed `app/public/models/characters/visitor.glb`, source Blender scripts under its existing owned directory. Asset must contain a skinned human, grounded origin, in-place `Idle` and `Walk` clips; optional `Run`. Include clip durations, nominal gait speed, bounds, mesh/skin/triangle/material counts, license/provenance and known limitations. No primitive stand-in counts as acceptance.
- CODEX owns skeleton-aware cloning, AnimationMixer lifecycle, idle/walk crossfade, speed-dependent timeScale and the single third-person camera rig. Only one system writes the camera transform.
- Camera-relative WASD/arrows, normalized diagonals, acceleration/deceleration and damped turning; drag/touch camera yaw and pitch, bounded follow distance and obstruction contraction. Menus, focus in form fields, blur and document hiding suspend input.
- Reduced motion uses stable following without cinematic acceleration. Accessible direct navigation remains secondary, explicitly separate from normal walking. No claim that camera travel proves human locomotion.

## Content, UI and streaming

- KIMI retains source-backed content ownership and existing handoff pack. Artifact metadata gets explicit world anchors through a CODEX adapter; geometry identity never silently substitutes for evidence.
- Proximity reveals only a title/date/interaction affordance. Explicit interaction opens content and registers discovery. A nearby but unread exhibit is not discovered automatically. Existing evidence, limitations, sources and scenario labels remain available in 2D.
- ANTIGRAVITY owns presentation, touch-control styling, HUD and accessible panels in its existing files. CODEX owns runtime input/animation contracts. Momentum, flips and particles must not overwrite the player or camera; optional effects follow the first walking acceptance gate.
- Each streamed visual segment has stable ID, bounds, asset URLs, anchors and collision metadata. Essential floors/controller/camera remain mounted while visuals load. Failed optional art shows an honest missing-asset state; critical renderer failure uses the existing accessible fallback.
- QA independently verifies displacement, animation clip playback, boundary/column collisions, camera obstruction, position-based years and lateral chronology, pause/blur, 2D content, screenshots and production build. FPS, network and physical-device claims require actual measurements.

## Ownership and dependencies

Existing Contract v4 ownership remains until the sole integrator publishes the approved replacement. New runtime modules belong to CODEX; proposed human/connected architectural assets belong to CLAUDE; content belongs to KIMI; UI belongs to ANTIGRAVITY; tests belong to ANTIGRAVITY_CLI. No worker may edit integration or manifests. No new physics dependencies installed; initial evaluation favors a flat-world kinematic controller, with Rapier reconsidered if slopes/complex contact make it necessary.

Architectural reference photograph path is pending. The HTML prototype was read at `~/Downloads/Open-Space-walkable-layout.html`. Preserve the current Warm Living Archive palette without claiming an unseen photo was matched. Official challenge statements must be reviewed before compliance claims.
