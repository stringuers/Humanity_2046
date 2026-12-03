# Integration ledger
Writer: CODEX.

Baseline: existing application preserved; baseline SHA and workspace mappings will be recorded in SETUP-RECEIPT.json after creation. No incoming agent contributions have been integrated.

Launch only after setup receipt exists and git worktree list matches expected mappings. Read ~/Desktop/Agents and all shared documents; verify git rev-parse --show-toplevel and git branch --show-current before editing. The full Master Prompt/specification remain required.

Handoff: owner records task, acceptance results, rendered inspection if applicable, commit SHA, files, known limitations and integration instructions in their own status document. CODEX acknowledges in CODEX.md. No notification is implied by a file write.

For each integration: ensure clean workspace, inspect git diff integration...agent/<branch> and commits; confirm task ownership and contract compatibility; merge only reviewed completed commits; follow active Kluster instructions and run relevant build/tests; record real results and resulting SHA here. Stop on conflicts and contact owner. Do not merge unrelated or uncommitted work.

Current review limitation: Kluster cannot connect and review tools are unavailable. Browser/performance/competition acceptance remains unverified. Source baseline is an inventory snapshot, not production approval.

## Baseline checks — 2026-12-03
Installed tools used directly; no dependency installation. TypeScript build and Vite production build: PASS. ESLint: FAIL (11 pre-existing errors): MuseumPanels.tsx set-state-in-effect (1); UI fast-refresh exports (7); sidebar render purity (1); MuseumBoundary unused error parameters (2). Build warns JS chunk is 1536.07 kB minified / 449.49 kB gzip; not a measured runtime performance result. No fresh browser inspection or end-to-end suite was run.
