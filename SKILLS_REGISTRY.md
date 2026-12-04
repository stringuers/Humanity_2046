# HUMANITY 2046 skills and tools

Reviewed 2026-12-03 by CODEX. Installation does not prove a worker has read a skill or started a task.

| Skill / tool | Source / reviewed revision | Assigned use | Status and activation evidence | Limitations |
|---|---|---|---|---|
| Game Studio | openai/plugins, `981b02c0c44058b595f3b4180002c3ae3c806d40`, plugin 0.1.2 | Team | Official manifest reviewed; declares MIT. Plugin search did not return an installable Game Studio entry. Selected skills installed below. | Full plugin is not installed or connected. |
| react-three-fiber-game | Same official revision; `.agents/skills/react-three-fiber-game` | CODEX | Newly installed with built-in skill-installer, read explicitly | Preserve existing React/R3F stack; no physics package automatically authorized. |
| web-game-foundations | Same official revision; `.agents/skills/web-game-foundations` | CODEX, architecture coordination | Newly installed and read explicitly | Simulation outside renderer; DOM for menus and accessible content. |
| game-playtest | Same official revision; `.agents/skills/game-playtest` | CODEX, ANTIGRAVITY_CLI | Newly installed and read explicitly by CODEX | Worker activation pending acknowledgement. Screenshots required for rendered acceptance. |
| threejs-r3f | cesartevisual/threejs-skills, `84f9bcb4bea1f7a28d57fe7f0af78f7f9c3dc467` | CODEX | Newly installed and read explicitly | MIT license reviewed; use installed library types. |
| threejs-animation | Same Three.js skills revision | CODEX, CLAUDE | Newly installed and read explicitly by CODEX | Worker activation pending. Imported clip names must be inspected. |
| threejs-interaction | Same Three.js skills revision | CODEX, ANTIGRAVITY | Newly installed and read explicitly by CODEX | Single transform owner; pointer/touch cancellation and keyboard equivalents required. |
| threejs-assets | Same Three.js skills revision | CODEX, CLAUDE, KIMI | Newly installed and read explicitly by CODEX | Asset licenses, skinned cloning, decoder requirements and memory need asset-specific verification. |
| threejs-debugging | Same Three.js skills revision | CODEX, QA | Newly installed and read explicitly by CODEX | Diagnose actual visible failures; no inferred FPS claims. |
| skill-installer | Preinstalled OpenAI system skill | CODEX | Explicitly invoked; helper and GitHub helper inspected, then used with pinned refs and project destination | Python initially lacked trusted CA configuration; retry used `/etc/ssl/cert.pem`, certificate checks remained enabled. |
| frontend-design | Existing `/Users/kilanimoemen/.agents/skills/frontend-design` | ANTIGRAVITY | Existing, no duplicate installed | Worker activation for current directive unverified. |
| ui-ux-pro-max | Existing `/Users/kilanimoemen/.agents/skills/ui-ux-pro-max` | ANTIGRAVITY | Existing, no duplicate installed | Optional design reference, no execution claim. |
| Ecctrl | pmndrs/ecctrl, current reviewed package 2.0.2 | CODEX evaluation | Official README and package peers inspected; not installed | Requires React >=19.2.7, Fiber >=9.4, Rapier >=2.2.0; current manifest React ^19.2.0. No dependency upgrades made. |
| React Three Rapier | pmndrs/react-three-rapier, reviewed package 2.2.0 | CODEX evaluation | Official README/package peers inspected; not installed | React19/Fiber9 compatible; adds Rapier WASM/runtime. Compare against flat-world kinematic controller before adding. |
| Three.js / R3F / Drei | Existing app manifest and node_modules; official docs | CODEX | Already present; preserve existing architecture | Verify exact installed versions before implementation. |
| glTF Transform | donmccurdy/glTF-Transform | Asset pipeline evaluation | Official project inspected; no CLI or dependency installed | Compression needs actual visual, decoder and load measurements. |
| vercel-labs/skills | Official repository | Installer alternative | Evaluated, not installed | Built-in installer already meets this task; avoid duplicate manager. |
| Kluster | Exposed tools inventory | Review | Only failure-notification tool exposed; prior result `connectionError` | Auto-review and dependency checker unavailable. No fabricated assessment. |
| External agents | Claude Code 2.1.19; Kimi Code 2.9.0; agy | Assigned worktrees | Process IDs and saved-session interface inspected; existing own status acknowledgements retained | Process existence is not acknowledgement of new walking-world directive. Do not launch duplicate editors. |

Only eight selected instruction skills were installed. No unknown upstream script was executed, no runtime dependency installed, and no global agent configuration changed. New skills are discoverable on the next turn; explicit reads above are the activation evidence for this turn. Supporting reference availability is checked separately before use.

## Current execution evidence

- Twelve official companion Markdown references were added under `.agents/references` at the same pinned OpenAI revision. No upstream script was executed.
- Antigravity IDE: existing `Humanity 2046 UI/UX Frontend` conversation `2bae4ac5-b4b5-4d25-929c-0a45efe7545e` visibly active. Current source-edit tools and prior skill reads observed. Walking contract update delivered through its existing message input and visibly queued for after its active turn; this is delivery evidence, not a new-task acknowledgement.
- QA CLI: process 70514 has conversation `e7a29c59-bb1c-460f-b467-3b2c1a192391` and its presence lock open. No duplicate QA session launched. Its existing baseline commit is `8b79f8c`.
- Claude: tools-disabled fresh startup check rejected with API error: installed 2.1.19 requires at least 2.1.280 for configured model. Existing asset handoff `84cf065` preserved. No CLI update, model substitution or duplicate editor launched.
- Kimi: fresh bounded startup check failed `No model configured`; sign-in/configuration required. Existing handoff pack preserved, no fabricated acknowledgement.
- Existing original-checkout agent processes were mapped by their working directories/session filenames, not inferred from an IDE window alone.
- Reviewable pure simulation implemented in `docs/walking-runtime-draft`. Temporary-path execution passed 15 tests and strict TypeScript. Moving it into the project exposed URI-encoded spaces in the test loader; corrected with `fileURLToPath`, then rerun before reporting project-path results.
- This draft is not wired to the application and does not satisfy the human-avatar/browser acceptance gate. Integration ownership and the photograph location remain pending user clarification.
- Final project-path verification (2026-12-04 Africa/Tunis): `node --test --test-reporter=dot docs/walking-runtime-draft/simulation.test.mjs` PASS, 15/15; strict standalone TypeScript PASS, exit 0; `git diff --check` PASS. The test harness portability issue was fixed, not suppressed. No application source, dependency manifest or existing worker contribution was overwritten.

## Sources and references

- Master Prompt and complete v2 specification: `~/Desktop/Agents-coordination/` (previously read; preserve originals).
- Spatial prototype: `~/Downloads/Open-Space-walkable-layout.html`, read. Parallel longitudinal domains, cross passages, union walkable boundaries and position-based time are the spatial reference.
- Architectural reference photograph: not yet located; filename/path requested. Do not claim a photograph was reviewed.
- Official Subject 2 PDF now exists at `~/Downloads/La-Nuit-de-lInfo-2026-Sujet-2.pdf`; exact challenge compliance remains unverified until its text and selected challenge statements are reviewed.
- Exclusive integration ownership: requested from the previously paused CODEX coordinator; shared engine edits wait for resolution. A pure simulation draft is being developed in `/private/tmp/humanity-walk-engine` without editing integration.


## Current reference-extension evidence — 2026-12-04

This section supersedes earlier pending-ownership/startup notes. The director assigned this task sole integration responsibility; Contract v5 records it. Claude Code was updated through its existing Homebrew installation to 2.1.332; its existing session successfully resumed and acknowledged REF-CLAUDE-001. No model was substituted. Its later print-mode implementation request met file/command approval restrictions; original in-flight asset work remains preserved. Do not launch a second asset editor.

Antigravity IDE acknowledged REF-ANTIGRAVITY-001 and explicitly read its scoped reference files/skills. UI commits f3798d1 and b5989b0 were reviewed and integrated; duplicate skill commit 5d3fb6b was excluded. Antigravity CLI acknowledged REF-ANTIGRAVITY_CLI-001 in existing session output; skills activation and independent full runtime proof remain pending. A scoped correction request was sent to that same conversation. Kimi CLI has no configured model and desktop delivery stalled; REF-KIMI-001 is unacknowledged. No photograph is available.

Current local checks: 32 walking/content tests pass; TypeScript, full app ESLint and production build pass. Largest emitted JS chunk is 1,173.58 kB (328.38 kB gzip); warning remains visible and threshold unchanged. Local reflections and measured-frame adaptive DPR use existing Three/R3F only. No runtime package was added. None of these checks proves an animated playable avatar or actual browser acceptance. CUA browser access host is currently unavailable.

## v6 review — CLAUDE (technical lead), 2026-12-04
- Reviewed the eight Codex-installed instruction skills under `.agents/skills` (game-playtest, react-three-fiber-game, web-game-foundations, threejs-r3f/-animation/-interaction/-assets/-debugging): Markdown plus agent yaml only, no scripts, no exec/download patterns. Kept as is; no reinstall or duplicate.
- Applied to LEAD-P0-001: simulation outside React (engine/walk), HUD in the DOM, 10 Hz snapshot to React, mixer created/uncached in its lifecycle, screenshot-based playtest (docs/validation/lead-p0-001).
- No new skills installed: none of the missing candidates covers a gap the reviewed set leaves open. Ecctrl and Rapier are not adopted (Contract v6). Blender stays headless; Blender MCP is not installed.
- The Claude worktree's project `.claude/skills` (threejs-skills copy) remains uncommitted there and was intentionally not merged (duplicate of the reviewed set).
