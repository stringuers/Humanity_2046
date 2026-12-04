/**
 * KIM-001 — Narrative Pack 1 as structured content.
 *
 * Source text: docs/content-research/ (adapted verbatim from KIMI Narrative
 * Pack 1, 2026-12-03). Voice principles: sophisticated but accessible; second
 * person for the visitor; no marketing superlatives; future content always
 * carries its uncertainty inside the sentence itself.
 *
 * These are English source strings for localization — they must stay in
 * structured content files like this one, never baked into textures.
 * No UI components here: ANTIGRAVITY decides where and when each string
 * is shown; this file only guarantees the wording and its intended context.
 */

/** Full voiceover/text block shown at the welcome portal. */
export interface CinematicIntro {
  /** Paragraphs in display order. */
  paragraphs: string[]
  /** Caption shown beside the lightweight 2D/text entry option. */
  lightweightEntryCaption: string
}

/** One contextual message from the museum guide. */
export interface GuideMessage {
  id: string
  /** When ANTIGRAVITY should surface it. */
  trigger:
    | 'first-greeting'
    | 'idle'
    | 'first-evidence-label'
    | 'empty-year'
    | 'leaving-unfinished'
  text: string
}

export interface GalleryIntroduction {
  galleryId: 'health' | 'energy-materials' | 'space'
  galleryName: string
  subtitle: string
  text: string
}

export interface ZoneTransition {
  id: string
  /** Year range the visitor is leaving and entering. */
  fromZone: string
  toZone: string
  text: string
}

export interface DiscoveryAcknowledgement {
  /** Matches ExhibitContent.id in ./exhibits.ts. */
  exhibitId: string
  /** Shown once, on the visitor's first open of the exhibit. */
  text: string
}

export const cinematicIntro: CinematicIntro = {
  paragraphs: [
    'You have been to 2046.',
    'You stood in cities that healed themselves, under skies cleaned by patient engineering, beside machines that learned without forgetting to be tools. And then you came back — and the memories began to fade, the way dreams fade: the most important things first.',
    'This museum was built to catch them.',
    'Every hall you enter rebuilds one memory — of what humanity achieved, what it is still attempting, and what it may yet dare. Some of what you will see is documented history. Some is research in progress. Some is only a possible future, labelled honestly as one.',
    'Walk in. Help us remember.',
  ],
  lightweightEntryCaption:
    'The same museum, without the architecture — every exhibit, every source, every story.',
}

export const guideMessages: GuideMessage[] = [
  {
    id: 'guide-first-greeting',
    trigger: 'first-greeting',
    text: 'Welcome back. I am the museum’s guide. I will not walk you through — the museum is yours to wander. But whenever a memory resists, ask.',
  },
  {
    id: 'guide-idle',
    trigger: 'idle',
    text: 'There is no wrong corridor here. The Collection Walk runs from 2006 to 2046; the galleries gather achievements by theme; the Forum waits at the end, keeping what you find.',
  },
  {
    id: 'guide-first-evidence-label',
    trigger: 'first-evidence-label',
    text: 'Every exhibit carries its honesty on its face: VERIFIED HISTORY is documented fact; CURRENT RESEARCH is work underway; PLAUSIBLE SCENARIO and SPECULATIVE FUTURE are clearly marked as what they are — possibilities, argued from evidence.',
  },
  {
    id: 'guide-empty-year',
    trigger: 'empty-year',
    text: 'Some years hold no exhibit. That is honest too — progress was never evenly distributed, and we will not invent triumphs to fill a silence.',
  },
  {
    id: 'guide-leaving-unfinished',
    trigger: 'leaving-unfinished',
    text: 'The memories you restored are kept. The museum will be here — 2046 is patient.',
  },
]

/** Welcome inscription for the Central Hall — “The Memory of Tomorrow”. */
export const centralHallWelcome: string[] = [
  'Forty-one years pass through this hall: twenty-one documented, ten in the making, ten imagined.',
  'The sculpture above you grows brighter with every memory you restore — not as a score, but as a reminder that the future is reconstructed by the living, one verified fact and one honest question at a time.',
]

export const galleryIntroductions: GalleryIntroduction[] = [
  {
    galleryId: 'health',
    galleryName: 'Health & Medicine',
    subtitle: 'The Human Repair Project',
    text: 'Every era believes it has seen the limits of healing. This gallery documents the moments those limits moved: a sentence edited in the genome, a recipe card written in mRNA — and, further along the walk, the plausible day when a cancer treatment is composed for one patient alone. Notice how slowly the groundwork moved, and how quickly the world changed once it held.',
  },
  {
    galleryId: 'energy-materials',
    galleryName: 'Clean Energy & Advanced Materials',
    subtitle: 'Powering Tomorrow',
    text: 'For seventy years humanity chased the power source of the stars. In this gallery you can hold the moment it was first touched — a pellet of frozen hydrogen, crushed by lasers into a fraction of a second of starfire — and weigh, honestly, the distance between that flash and a power plant. The future exhibits here are wagers, and we show you the odds.',
  },
  {
    galleryId: 'space',
    galleryName: 'Space Exploration',
    subtitle: 'Beyond the Blue Planet',
    text: 'Spaceflight is humanity’s longest conversation with difficulty. Here you will find a small spacecraft that flew nine years to turn a point of light into a world; eight telescopes that became one planet-sized eye; and, at the speculative end of the walk, a village on the Moon that does not exist yet — presented with the engineering and the humility it would require.',
  },
]

export const zoneTransitions: ZoneTransition[] = [
  {
    id: 'transition-documented-to-researched',
    fromZone: '2006–2026',
    toZone: '2027–2036',
    text: 'Here the record ends and the work-in-progress begins. Everything ahead of this line is grounded in laboratories and launchpads you can visit today — but none of it is finished. Dates from here on are corridors, not appointments.',
  },
  {
    id: 'transition-researched-to-speculative',
    fromZone: '2027–2036',
    toZone: '2037–2046',
    text: 'Beyond this line, even the evidence thins into intention. These exhibits are clearly imagined futures — arguments about what humanity could do, made with the lights on. Treat them as questions the museum is asking you back.',
  },
]

export const discoveryAcknowledgements: DiscoveryAcknowledgement[] = [
  {
    exhibitId: 'golden-eye',
    text: 'Memory restored. Twenty-five years, fourteen countries and one flawless unfolding — the deepest look back in time ever taken was also an act of cooperation.',
  },
  {
    exhibitId: 'twice-a-year',
    text: 'Memory restored. The breakthrough was not only a molecule but a calendar — twice a year instead of every day. What remains is the fight over who gets to keep that calendar.',
  },
  {
    exhibitId: 'boots-back',
    text: 'Possible memory examined. The rockets have flown and the plan is official — but this landing lives in the future tense. The museum will move this exhibit if reality demands it.',
  },
  {
    exhibitId: 'messenger-cure',
    text: 'Memory restored. The fastest vaccine in history was forty years in the making — a reminder that breakthroughs are usually the visible tip of invisible patience.',
  },
  {
    exhibitId: 'black-hole-shadow',
    text: 'Memory restored. To see the unseeable, humanity did not build a bigger instrument. It built a bigger we.',
  },
  {
    exhibitId: 'fusion-ignition',
    text: 'Memory restored. For less than a billionth of a second, a laboratory held a star — and the honest footnote beneath that headline is part of the achievement.',
  },
  {
    exhibitId: 'fusion-first-light',
    text: 'Possible memory examined. This future has factories, contracts and magnets behind it — and a fifty-year history of arriving late. Hold it hopefully and lightly.',
  },
  {
    exhibitId: 'tailored-immunity',
    text: 'Possible memory examined. The first proof arrived in a trial, not a headline — which is exactly how medicine is supposed to work.',
  },
  {
    exhibitId: 'lunar-doorstep',
    text: 'Speculative memory examined. No one has signed for this future. But every obstacle it must overcome is already listed, priced and partially engineered — which is more than most dreams can say.',
  },
]

/** Closing narrative for the Forum of Possibilities. */
export const forumClosing: string[] = [
  'You reached the end of the walk, which is not the end of the story.',
  'Everything you passed divides into three kinds of light: the steady glow of what is documented, the flicker of what is being attempted now, and the darkness beyond 2036 that no one has filled in yet.',
  'The museum’s wager is simple: that seeing the difference between these three — clearly, honestly, without exaggeration in either direction — is itself a kind of progress. History proves what cooperation can do. Research shows what it is doing. The unwritten years ask what it should do next.',
  'You came here losing memories of 2046. You leave carrying something better than memories: the evidence for which futures are worth rebuilding — and the knowledge that the next exhibit in this museum is not ours to design.',
  'It is yours.',
]

/**
 * Phase Four — environmental storytelling for the open-space segment.
 * Movement-linked moments keyed to real anchors in
 * open-space-segment.nav.json v1.0.0. Short by design: the architecture
 * does the talking; the words arrive once and step aside.
 */
export interface EnvironmentalMoment {
  id: string
  /** Anchor or trigger the runtime listens to. */
  trigger:
    | { kind: 'anchor'; anchor: string }
    | { kind: 'crossing-into-future' } // avatar's x crosses 0 (past 2026 line)
    | { kind: 'passage'; passageId: 'P1' | 'P2' }
  text: string
}

export const segmentMoments: EnvironmentalMoment[] = [
  {
    id: 'moment-hall-entry',
    trigger: { kind: 'anchor', anchor: 'NAV_OPEN_SPACE_ENTRY' },
    text: 'Nine years stand open before you — seven already written, two still being argued. Walk the spine to 2026, or turn into any hall: what we healed, what we built, what we saved.',
  },
  {
    id: 'moment-domain-humanity',
    trigger: { kind: 'anchor', anchor: 'DOMAIN_D1_PATH' },
    text: 'HUMANITY — the years measured in bodies healed and minds reached.',
  },
  {
    id: 'moment-domain-technology',
    trigger: { kind: 'anchor', anchor: 'DOMAIN_D2_PATH' },
    text: 'TECHNOLOGY — the years measured in new instruments and new reach.',
  },
  {
    id: 'moment-domain-planet',
    trigger: { kind: 'anchor', anchor: 'DOMAIN_D3_PATH' },
    text: 'PLANET — the years measured in what the Earth got back.',
  },
  {
    id: 'moment-ring-2026',
    trigger: { kind: 'anchor', anchor: 'INSTALLATION_2026' },
    text: 'You are standing inside the present. This bronze ring is 2026 — the year the museum is being built, the hinge of the whole walk. Behind you: what happened. Ahead: what might.',
  },
  {
    id: 'moment-crossing-future',
    trigger: { kind: 'crossing-into-future' },
    text: 'From this step on, nothing is a memory. The bays ahead hold scenarios — argued from evidence, labelled with their doubts, and open to being wrong.',
  },
  {
    id: 'moment-passage-p1',
    trigger: { kind: 'passage', passageId: 'P1' },
    text: 'A side door in 2023: the year insists that healing and invention are the same story seen from two windows.',
  },
  {
    id: 'moment-passage-p2',
    trigger: { kind: 'passage', passageId: 'P2' },
    text: 'A side door in 2029: near the far edge of the knowable, the halls stop pretending to be separate.',
  },
  {
    id: 'moment-challenge-approach',
    trigger: { kind: 'anchor', anchor: 'CHALLENGE_ENTRANCE_ch2' },
    text: 'Beyond this veil the museum stops showing and starts asking. Not yet — the questions are still being written.',
  },
]
