# Decisions
Writer: CODEX.

- ADR-001: Preserve existing React/R3F museum as the implementation baseline. Do not reinitialize the application or replace the stack.
- ADR-002: Create a project-local Git repository because inherited Git root was Downloads. Do not stage, commit or change the parent repository. Branch integration belongs to CODEX; workers get physical Git worktrees.
- ADR-003: Desktop coordination is external to Git, with one writer per document. coordination-preview/ is a bootstrap snapshot only; active shared state is ~/Desktop/Agents-coordination/. Never overwrite live state from the snapshot.
- ADR-004: Establish ownership around actual existing files rather than redesigning the directory hierarchy. Architecture and UI are already implemented; begin with audits and incremental improvements.
- ADR-005: Full Master Prompt and specification are unavailable in the supplied project. Existing app calls itself The Memory of Tomorrow; HUMANITY 2046 may be the parent project. Do not silently rename or invent challenge requirements. Director request pending.
- ADR-006: Git worktrees isolate edits by convention, not OS enforcement. Each external application must be opened in its assigned path, verify branch/top-level and follow ownership. No external agents have been launched by this setup.
- ADR-007: Kluster connection failure prevents automated review. Only a failure-notification tool is exposed; no auto-review or dependency checker is available. Record the limitation; do not claim reviewed or install dependencies.
