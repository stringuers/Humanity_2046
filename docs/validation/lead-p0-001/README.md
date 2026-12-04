# LEAD-P0-001 — real-application validation (2026-12-04)
Driver: `app_qa.mjs` (Node 22 + headless Google Chrome via CDP, ANGLE Metal on Apple M4). No dependency installs.
Run: `npm run build && npx vite preview --port 5175`, then `node docs/validation/lead-p0-001/app_qa.mjs http://127.0.0.1:5175 <outDir> [w h mobile]`.
The app exposes `window.__WORLD_QA__` only when the URL contains `?qa`.

| Check (production preview, 1440x900) | Result |
|---|---|
| Welcome → "Enter the museum" → open space ready | 1.98 s, avatar loaded, year 2026, domain humanity |
| Walk (W) | 1.4 m/s, `walk` clip throughout, `idle` on release |
| Brisk (Shift+D) across years | 2.6 m/s, 2026 → 2027 …; stopped by spine edge/walls (x clamps at 2.5 in the court) |
| Wall contact | position always `canStand`, no penetration |
| Route through passage P1 | humanity → technology at year 2023 |
| Proximity → E → inspection | fusion-ignition (Kimi) prompt, eye-level framing, curated card; Escape closes |
| Legacy exhibit | golden-eye opens Antigravity's artifact notice |
| Tap-to-walk | route started, arrived ~1.4 m ahead (floor point under the tap) |
| Performance | 60 fps, 133 draw calls (incl. shadow pass), ~452 k triangles, 7.23 MB / 57 requests first load |
| Console (production) | only `THREE.Clock` deprecation warning (from R3F) |
| Mobile 390x844 touch | same flow passes; 93 draw calls; joystick + map + chronology visible |

Not covered: real touch hardware, low-end GPUs, Safari/Firefox, screen readers in walk mode, long-session memory.
Development-mode React warning "synchronously unmount a root" (drei Html on entry) appears only in `vite dev`; pre-existing.
