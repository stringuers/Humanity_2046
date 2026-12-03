# Reviewable walking-runtime draft

Pure simulation code, not connected to the application. Preserved here while exclusive integration ownership is resolved. No avatar, rendered architecture or browser acceptance is claimed.

Run `node --test docs/walking-runtime-draft/simulation.test.mjs` from the project root using the existing app dependencies. No installation required.

The tests exercise real movement, collision, grounded flat surfaces, 41 position-based years, lateral domain crossings, hysteresis, pause/resume, camera obstruction math and deterministic 30/60/144 Hz trajectories. The implementation is limited to a flat-floor first slice. It requires reviewed visual assets, one runtime camera owner, input suspension, animation integration and actual playtesting before acceptance.

Kluster automatic review is unavailable in this session; only its failure-notification tool is exposed. No automated Kluster assessment is claimed.
