---
name: museum-evidence-research
description: Research and verify HUMANITY 2046 exhibit claims — find primary sources, verify dates and contributors, classify evidence status, and record citations that directly support each claim. Use whenever an exhibit, year marker, or factual statement is added or reviewed.
---

# Museum Evidence Research

Reusable workflow for KIMI research tasks in HUMANITY 2046. Goal: every published claim traces to a real, retrieved source that directly supports it.

## Inputs

- Claim or exhibit topic (achievement, date, contributors, impact).
- Target evidence status (one of the five editorial categories).

## Procedure

1. **Frame the claim precisely.** Separate discovery, invention, prototype, clinical/regulatory approval, and deployment. A claim that mixes stages is split before research.
2. **Search primary and institutional sources first**, per the source-quality hierarchy (peer-reviewed > scientific agencies > UN bodies > government > universities > reputable science journalism for context only). Retrieve the actual page/document — a search-result snippet is not verification; read enough of the source to confirm it supports the specific claim.
3. **Record each source** with: `title`, `publisher`, `url` (HTTPS), `publishedAt` (actual ISO date, or `null` if genuinely unknown — never invent), `accessedAt` (actual date), `sourceType` (`primary` / `peer-reviewed` / `institutional` / `context`).
4. **Classify evidence** using exactly: `VERIFIED HISTORY` (occurred by end of 2026, directly sourced), `CURRENT RESEARCH` (active documented work), `PLAUSIBLE SCENARIO` (future, sources required for its current basis), `SPECULATIVE FUTURE` (imaginative; sources optional but basis identified), `UNRESOLVED` (evidence incomplete or contested). `VERIFIED HISTORY` requires year ≤ 2026 and at least one source.
5. **For future scenarios** complete the template: current basis, assumptions, barriers, risks, qualitative confidence explanation (no fabricated probabilities). The scenario year is a setting, not a milestone.
6. **Write limitations honestly**: what the source does NOT prove (scope, sponsorship, topline-vs-peer-reviewed status, promotional bias).
7. **Log the research** in `docs/content-research/` with retrieval date and the claim-to-source mapping so QA can re-verify independently.

## Hard rules

- Never fabricate citations, URLs, dates, statistics, contributors, or outcomes.
- Institutional homepages are starting points, not citations for specific claims.
- Distinguish a sponsor's announcement from independent or peer-reviewed evidence.
- If verification is impossible with available tools, label `UNRESOLVED` and say what is missing.
