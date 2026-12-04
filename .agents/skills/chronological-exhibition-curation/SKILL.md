---
name: chronological-exhibition-curation
description: Connect HUMANITY 2046 exhibits to year markers, thematic galleries, neighboring discoveries and human impact — for the avatar-walked 2006–2046 spatial journey. Use when placing, sequencing or relating exhibits.
---

# Chronological Exhibition Curation

Reusable workflow for KIMI curation tasks in HUMANITY 2046. The museum is a physical walk from 2006 to 2046; content is designed for spatial discovery, not a card list.

## Procedure

1. **Respect the chronology contract.** 41 navigable markers, 2006–2046 inclusive. Zones: 2006–2026 documented, 2027–2036 near-future, 2037–2046 speculative. Evidence labels describe each claim independently of its zone. Never invent an achievement to fill an empty year — an honest empty marker is a feature (it has its own guide message).
2. **Place exhibits deliberately.** Prefer years that are empty and galleries that are unrepresented; a second exhibit in a year is allowed when the pairing is meaningful (e.g., two 2022 landmarks). Record placement rationale and neighboring exhibits (previous/next year, same gallery) for each addition.
3. **Weave thematic connections.** Every exhibit lists `relatedExhibitIds` across gallery boundaries (e.g., mRNA 2020 ↔ CRISPR 2012 ↔ personalized vaccines 2033) so visitors experience progress as a web, not silos.
4. **Write for physical exploration.** Per exhibit provide: short architectural label (≤ ~8 words, readable from a distance), year marker text, proximity-triggered introduction (one or two spoken-style sentences), one-sentence human-impact statement, then the full dossier. The central idea must land without opening a panel.
5. **Assign a meaningful interaction technique** from the approved vocabulary — liquid cursor reveal (expose archival detail), particle disintegration (reconstruct fading memories), 3D product flip (compare eras), cylinder carousel (connected discoveries), genie scroll (unfold depth), clip-path reveal (introduce an achievement), hyperspace transition (cross into post-2026 futures). The technique must serve the story; no decorative use.
6. **Check gallery balance** across the ten collections and flag under-represented galleries for the next pack rather than padding weak content.
7. **Record curation decisions** in `docs/content-research/` (placement map, gaps, rationale) so CODEX/CLAUDE can align geometry and ANTIGRAVITY can align presentation.

## Hard rules

- Content stays in structured data files, never hard-coded in components or baked into textures; all strings are localization source.
- Evidence status must render as text (never colour alone).
- The future is never presented as realized fact — zone labels, scenario templates and uncertainty notes travel with the content.
