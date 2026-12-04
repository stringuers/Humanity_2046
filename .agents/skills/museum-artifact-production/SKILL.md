---
name: museum-artifact-production
description: Produce HUMANITY 2046 exhibit artifacts — generate or specify a 3D model, review visual accuracy against the evidence, check scale/orientation, export validated GLB, and prepare integration metadata. Use for every exhibit visual asset.
---

# Museum Artifact Production

Reusable workflow for KIMI artifact tasks in HUMANITY 2046.

## Procedure

1. **Design brief first.** One sentence: what the object must teach. Sketch composition (base, hero element, accent) and pick materials from the Warm Living Archive palette (ivory #F4EFE4, forest #173D2E, gold #C4A46C, stone #C9C1B1, charcoal #17221D; muted accents allowed per exhibit).
2. **Choose the production route.** Prefer reproducible Blender Python scripts (headless) for procedural artifacts; use authorized AI 3D generation only where genuinely available and inspect the result. Never claim a generation capability that was not exercised; never substitute an image for a required mesh.
3. **Respect the geometry contract.** Meters; Blender Z-up source exported with the standard glTF conversion (runtime Y-up, no double conversion); origin at base centre; artifact maquettes ~0.3–1.0 m; keep triangles efficient (rough guide < 25k per artifact); stable object naming with the exhibit/artifact ID as root.
4. **Legibility over realism.** Content-critical elements (strands, plasma, markers) must remain visible without relying on transmission/refraction support; prefer open or cutaway structures when in doubt. Emissive materials must degrade gracefully.
5. **Export GLB per artifact** and record metadata: unique ID, title, intended exhibit, year, file path, SHA-256, bytes, dimensions/bounds, orientation, physical scale, materials, texture info, anchors/hotspots, license/provenance, suggested display platform, interaction metadata, and honest limitations.
6. **Validate the export** in a fresh scene: reimport the GLB, confirm root name matches the artifact ID, mesh is grounded at zero, bounds and triangle counts are re-measured (post-export, not source-side estimates), then render at least one preview and visually inspect it. Fix and re-export on any defect.
7. **Handoff.** Assets go to `public/models/exhibits/` with metadata; placement, anchors and runtime registration are requested from CLAUDE/CODEX — never edit their files.

## Hard rules

- No third-party geometry without verified license; record provenance for everything.
- Do not claim historical/engineering accuracy for stylized or speculative models — state it in `limitations`.
- Do not report triangle counts, sizes, or frame rates that were not actually measured.
