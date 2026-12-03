# HUMANITY 2046 workspace instructions

Before editing, read ~/Desktop/Agents and every document in ~/Desktop/Agents-coordination/. If missing or inaccessible, report the blocker. coordination-preview/ is a bootstrap snapshot, not live shared status.

Use only your assigned workspace/branch and files in CONTRACTS.md. CODEX owns integration and shared manifests. CLAUDE owns Blender/assets. ANTIGRAVITY owns UI. ANTIGRAVITY_CLI owns independent tests/audits. Never edit another agent's status file. Read the complete Master Prompt in the shared directory (also transcribed in docs/MASTER_PROMPT_FROM_CHAT.md). The separate specification and official challenge statements have not been supplied; report that limitation and proceed with the bounded, explicitly assigned tasks in TASKS.md. Do not invent missing challenge requirements.

Run git rev-parse --show-toplevel and git branch --show-current at startup. CODEX uses original project/integration. Workers use ~/Desktop/HUMANITY-Worktrees/{claude,antigravity,antigravity-cli} and respective agent/claude-3d, agent/antigravity-ui, agent/antigravity-qa branches. Worktrees are separate editable trees; they do not enforce access permissions.

Follow the user's Kluster rules: auto-review immediately after file changes, dependency validation before package operations, exact returned chat ID on later calls, announce issues before fixes, complete agent_todo_list and report the full review journey. Never fabricate reviews. At bootstrap only the failure-notification tool was exposed and it returned connectionError. Report tool unavailability if it persists. No dependency installation is authorized outside the shared contract process.
