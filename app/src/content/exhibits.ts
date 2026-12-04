import type { ExhibitContent } from '../types/content'

/**
 * KIM-001 — first curated exhibition collection (six exhibits).
 * Research and verification log: docs/content-research/research-notes.md
 * Artifact provenance/metadata: public/models/exhibits/metadata.json
 * Spatial presentation layer: ./spatial.ts
 *
 * Every source below was retrieved and read on 2026-12-03. Years deliberately
 * left empty elsewhere in the 2006–2046 walk remain empty — no padding.
 */

/**
 * The single exhibit ready for immediate journey validation in Claude's
 * physically built 2022–2030 open-space segment: it has a complete dossier,
 * a validated GLB, and a real bay — EXHIBIT_D3_2022 (PLANET domain).
 * ('messenger-cure', 2020, has no bay in the current segment; it returns
 * when the 2006–2021 segment is built.)
 */
export const firstSliceExhibitId = 'fusion-ignition'

const ACCESSED = '2026-12-03'

export const exhibitContent: ExhibitContent[] = [
  {
    id: 'black-hole-shadow',
    title: 'The Shadow of a Black Hole',
    subtitle: 'Earth becomes a single telescope',
    year: 2019,
    galleryId: 'space',
    humanChallenge:
      'A black hole traps even light, so by definition it cannot be seen. The only hope is to catch its silhouette against the superheated gas falling toward it — a target so small that resolving the shadow of M87’s black hole from Earth is like reading a newspaper in Paris from a café in New York.',
    breakthrough:
      'In April 2017, eight radio telescopes on four continents observed together as a single Earth-sized instrument. On 10 April 2019 the Event Horizon Telescope collaboration unveiled the result: the first direct image of a black hole’s shadow — a glowing ring of hot gas around the darkness at the heart of galaxy Messier 87, 55 million light-years away, with a mass 6.5 billion times that of the Sun.',
    howItWorks:
      'No telescope dish is sharp enough alone, but two dishes far apart act like fragments of a dish as wide as the distance between them. The EHT synchronized telescopes from Hawaii to Spain to the South Pole with atomic clocks; the recorded data — too much for the internet — travelled by airplane. Four independent imaging teams, working blind, reconstructed the same bright ring and dark centre that Einstein’s theory predicts.',
    humanImpact:
      'Within two days, more than a billion people had seen the image. It turned a prediction of general relativity into something humanity could see, and proved that planet-scale cooperation can build instruments no single nation could.',
    contributors: [
      'The Event Horizon Telescope Collaboration — more than 200 researchers',
      'Sheperd Doeleman, EHT project director',
      'Heino Falcke, chair of the EHT Science Council',
      'Imaging teams including Katie Bouman',
      'The ALMA and APEX observatories and partner institutions worldwide',
    ],
    limitations: [
      'The image is a reconstruction from extremely sparse interferometric data, produced by independent teams and algorithms — not a photograph in the everyday sense.',
      'Resolution is about 20 microarcseconds: the ring and shadow are real, fine detail inside them is not.',
      'The image shows the glowing surroundings and shadow, not the event horizon’s surface.',
    ],
    risksAndEthics: [
      'A quiet lesson in research culture: the collaboration built in blind cross-checks precisely so no single team’s expectations could shape the result.',
    ],
    evidenceStatus: 'VERIFIED HISTORY',
    sources: [
      {
        title: 'Astronomers Capture First Image of a Black Hole (press release eso1907)',
        publisher: 'European Southern Observatory',
        url: 'https://www.eso.org/public/news/eso1907/',
        publishedAt: '2019-04-10',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title:
          'First M87 Event Horizon Telescope Results. I. The Shadow of the Supermassive Black Hole (The Astrophysical Journal Letters 875:L1)',
        publisher: 'Event Horizon Telescope Collaboration / IOP Publishing',
        url: 'https://doi.org/10.3847/2041-8213/ab0ec7',
        publishedAt: '2019-04-10',
        accessedAt: ACCESSED,
        sourceType: 'peer-reviewed',
      },
    ],
    uncertaintyNote:
      'None for the event itself. The black-hole mass estimate carries measurement uncertainty documented in the published papers.',
    relatedExhibitIds: ['golden-eye', 'pluto-encounter'],
    interactionConcept:
      'Build the baseline (cylinder carousel): the visitor places virtual telescopes on a slowly turning globe and watches the blurry blob sharpen into a ring as the array widens — discovering why the collaboration needed a planet-sized instrument, not a bigger dish.',
    visualAsset: {
      url: '/models/exhibits/black-hole-shadow.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: null,
  },
  {
    id: 'messenger-cure',
    title: 'The Messenger Cure',
    subtitle: 'The first mRNA vaccines reach the world',
    year: 2020,
    galleryId: 'health',
    humanChallenge:
      'When a new virus spreads worldwide, traditional vaccine development — growing viruses or proteins in cell cultures — takes years that a pandemic does not grant. Humanity needed a way to design a vaccine as fast as a viral genome could be read.',
    breakthrough:
      'In December 2020, less than a year after a new coronavirus was identified, the first vaccines built on messenger RNA were authorized for emergency use: the United Kingdom on 2 December, the US FDA on 11 and 18 December, and the WHO’s first emergency use validation on 31 December. The speed rested on decades of quiet work showing that chemically modifying mRNA’s building blocks lets it slip past the body’s alarms and deliver its instructions safely.',
    howItWorks:
      'Think of mRNA as a recipe card rather than a kitchen. Instead of growing the virus, the vaccine hands a cell a single recipe — the coronavirus spike protein — inside a tiny lipid bubble that protects it on the way in. The cell reads the card, shows the protein to the immune system, and the card is discarded. Karikó and Weissman’s key discovery was that swapping one molecular letter stops the immune system from destroying the recipe before it can be read.',
    humanImpact:
      'More than 13 billion COVID-19 vaccine doses of all types were administered globally in the years that followed, and the Nobel Committee credits the mRNA vaccines with saving millions of lives and allowing societies to reopen. The same platform now underpins research into influenza, HIV and cancer.',
    contributors: [
      'Katalin Karikó and Drew Weissman — nucleoside base modification discoveries',
      'The BioNTech, Pfizer and Moderna teams',
      'Clinical-trial volunteers worldwide',
      'Regulators and WHO reviewers who worked under emergency procedures',
    ],
    limitations: [
      'The sources document emergency authorizations and the underlying discoveries — not final full approvals, long-term effectiveness, or equal access.',
      'WHO paired its first validation with a warning that supply for priority populations everywhere required far greater global effort.',
      'Figures for lives saved are model-based estimates, not precise counts.',
    ],
    risksAndEthics: [
      'Emergency authorization traded some certainty for speed under transparent review — a trade-off the exhibit presents, not hides.',
      'The pandemic exposed deep inequity in who received doses first; trust, patent and manufacturing questions remain part of the honest record.',
    ],
    evidenceStatus: 'VERIFIED HISTORY',
    sources: [
      {
        title:
          'WHO issues its first emergency use validation for a COVID-19 vaccine and emphasizes need for equitable global access',
        publisher: 'World Health Organization',
        url: 'https://www.who.int/news/item/31-12-2020-who-issues-its-first-emergency-use-validation-for-a-covid-19-vaccine-and-emphasizes-need-for-equitable-global-access',
        publishedAt: '2020-12-31',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title: 'Press release: The Nobel Prize in Physiology or Medicine 2023 (Karikó and Weissman)',
        publisher: 'The Nobel Assembly at Karolinska Institutet',
        url: 'https://www.nobelprize.org/prizes/medicine/2023/press-release/',
        publishedAt: '2023-10-02',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
    ],
    uncertaintyNote:
      'None for the documented events of December 2020. Downstream impact figures are estimates and are presented as such.',
    relatedExhibitIds: ['genome-editors', 'tailored-immunity'],
    interactionConcept:
      'Zoom the shell (genie scroll): the visitor moves from the vial into the magnified lipid nanoparticle, opening concentric layers — lipid shell, mRNA strand, the single swapped molecular letter — each layer one sentence deep. The final layer links forward to 2033’s personalized cancer vaccines.',
    visualAsset: {
      url: '/models/exhibits/messenger-cure.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: null,
  },
  {
    id: 'fusion-ignition',
    title: 'Starfire, Contained',
    subtitle: 'The first laboratory fusion ignition',
    year: 2022,
    galleryId: 'energy-materials',
    humanChallenge:
      'Fusion powers the Sun, but on Earth it demands conditions — over 100 million degrees, pressures beyond comprehension — that vaporize any container. The question since the 1950s: can we bottle a star briefly enough to harvest its energy?',
    breakthrough:
      'On 5 December 2022, 192 laser beams at the National Ignition Facility converged on a fuel capsule smaller than a peppercorn. For a fraction of a second it released more fusion energy — 3.15 megajoules — than the 2.05 megajoules of laser light that struck it: the first controlled fusion ignition in history.',
    howItWorks:
      'NIF’s answer is inertial confinement: the lasers heat a gold cylinder called a hohlraum until it floods with X-rays, crushing a frozen hydrogen capsule inward so fast that its core ignites before it can blow apart. Ignition means the fire feeds itself — helium nuclei born in the reaction deposit their energy back into the fuel, the moment a spark becomes a flame.',
    humanImpact:
      'Ignition proved that the physics of a star can be crossed in a laboratory on Earth. It validated half a century of theory, supercomputing and precision manufacturing, catalysed public and private fusion programmes worldwide — and became a benchmark for scientific honesty about what “net energy” does and does not mean.',
    contributors: [
      'The National Ignition Facility team at Lawrence Livermore National Laboratory',
      'Collaborators across US national laboratories',
      'The US Department of Energy and National Nuclear Security Administration',
    ],
    limitations: [
      'The gain counts only energy on target: the laser system drew roughly 300 megajoules of electricity to deliver its 2-megajoule pulse, so the facility as a whole consumed far more energy than it produced.',
      'NIF is a research instrument whose primary mission is nuclear stockpile stewardship, not a prototype power plant.',
      'The result was later peer-reviewed and repeated with higher yields; the December 2022 shot remains the historic first.',
    ],
    risksAndEthics: [
      'NIF exists primarily to maintain nuclear weapons without test explosions. The exhibit presents this dual purpose plainly: the same physics that promises clean power also stewards arsenals.',
    ],
    evidenceStatus: 'VERIFIED HISTORY',
    sources: [
      {
        title: 'DOE National Laboratory Makes History by Achieving Fusion Ignition',
        publisher: 'US Department of Energy',
        url: 'https://www.energy.gov/articles/doe-national-laboratory-makes-history-achieving-fusion-ignition',
        publishedAt: '2022-12-13',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title: 'National Ignition Facility Achieves Fusion Ignition',
        publisher: 'Lawrence Livermore National Laboratory',
        url: 'https://www.llnl.gov/news/national-ignition-facility-achieves-fusion-ignition',
        publishedAt: '2022-12-13',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
    ],
    uncertaintyNote:
      'None for the shot itself. Energy figures are the officially announced values for the 5 December 2022 experiment.',
    relatedExhibitIds: ['fusion-first-light'],
    interactionConcept:
      'Make the shot (liquid cursor reveal): the visitor sweeps across two hidden ledgers — energy on target versus energy from the wall — and feels for themselves why “net energy” needs a footnote, and why the footnote does not diminish the achievement.',
    visualAsset: {
      url: '/models/exhibits/fusion-ignition.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: null,
  },
  {
    id: 'fusion-first-light',
    title: 'Fire Brought Home',
    subtitle: 'A plausible first: fusion reaches the grid',
    year: 2032,
    galleryId: 'energy-materials',
    humanChallenge:
      'Ignition proved the physics; it did not build a power plant. A grid-ready reactor must hold its star continuously, breed its own tritium fuel, survive years of neutron bombardment, and produce far more electricity than it consumes — all at a cost anyone will pay.',
    breakthrough:
      'In this scenario, the early 2030s bring a first: a compact tokamak in Virginia — ARC, built on high-temperature superconducting magnets — begins feeding fusion power to an electricity grid, while the great international ITER machine approaches its own first research plasmas in France.',
    howItWorks:
      'Stronger magnets are fusion’s transistor moment: magnetic pressure grows with the square of the field, so doubling the field lets a machine shrink many times over. Smaller machines are faster and cheaper to build — which is why the fusion race moved from national laboratories toward factories.',
    humanImpact:
      'If it happens, fusion’s first grid connection would mark the beginning of energy that is carbon-free, fuel-abundant and incapable of meltdown. Even partial success transfers hard-won capability — superconductors, robotics, plasma control — into every neighbouring industry. The exhibit insists on the “if”.',
    contributors: [
      'In this scenario: the engineers of Commonwealth Fusion Systems and their rivals and partners worldwide',
      'Behind them, the ITER collaboration of 33 nations',
    ],
    limitations: [
      'As of late 2026 no fusion device has delivered electricity to any grid.',
      'SPARC, ARC’s demonstration machine, had not yet achieved its targeted net energy gain; ARC’s early-2030s date is a company target, and ITER’s 2034 date is an international baseline already once delayed.',
      'Treat 2032 as a plausible corridor, not a promise.',
    ],
    risksAndEthics: [
      'Fusion’s promise can crowd out investment in proven renewables deployable today.',
      'Governance questions follow: who owns a technology this valuable, and do early plants serve data centres before they serve the grid’s poorest users?',
    ],
    evidenceStatus: 'PLAUSIBLE SCENARIO',
    sources: [
      {
        title: 'Commonwealth Fusion Systems to Build World’s First Commercial Fusion Power Plant in Virginia',
        publisher: 'Commonwealth Fusion Systems (via PR Newswire)',
        url: 'https://www.prnewswire.com/news-releases/commonwealth-fusion-systems-to-build-worlds-first-commercial-fusion-power-plant-in-virginia-302333787.html',
        publishedAt: '2024-12-17',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title: 'World Fusion Outlook 2025 — ARC (Commonwealth Fusion Systems) status entry',
        publisher: 'International Atomic Energy Agency',
        url: 'https://www-pub.iaea.org/MTCD/publications/PDF/p15935-25-02871E_WFO25_web.pdf',
        publishedAt: null,
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
      {
        title: 'ITER project timeline — start of research operations 2034, deuterium-tritium operations 2039',
        publisher: 'ITER Organization',
        url: 'https://www.iter.org/few-lines',
        publishedAt: null,
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
    ],
    uncertaintyNote:
      'High. Fusion timelines have slipped for fifty years; SPARC’s net-energy demonstration and ARC’s economics are unproven gates ahead. The 2032 marker is placed inside the announced corridor precisely to be tested against reality as it arrives.',
    relatedExhibitIds: ['fusion-ignition'],
    interactionConcept:
      'The optimism slider (3D product flip): the visitor drags between the timelines fusion makers announced and the dates they delivered — NIF, ITER, SPARC — then places their own bet for first grid power. The exhibit remembers the museum’s answer: 2032, with the evidence on the wall.',
    visualAsset: {
      url: '/models/exhibits/fusion-first-light.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: {
      currentBasis:
        'High-temperature superconducting magnets demonstrated at 20 tesla in 2021; CFS’s SPARC tokamak under construction targeting net fusion energy in 2027; the ARC plant announced for Chesterfield County, Virginia (December 2024) with a 200 MW Google power purchase agreement; ITER’s revised baseline targets research operations in 2034.',
      assumptions: [
        'SPARC demonstrates net fusion energy gain roughly on schedule.',
        'Engineering scale-up from SPARC to ARC succeeds, including tritium breeding and neutron-resistant materials.',
        'Licensing, financing and grid integration proceed without major delay.',
      ],
      barriers: [
        'Fifty years of fusion timelines slipping; first-of-a-kind cost overruns.',
        'Unproven continuous operation, fuel cycle and component lifetime.',
        'Competition from rapidly cheapening renewables and storage.',
      ],
      risks: [
        'Capital and policy attention diverted from deployable clean energy.',
        'Early capacity captured by large private buyers rather than public grids.',
      ],
      confidenceExplanation:
        'Plausible rather than likely: the physics gate has a funded, credible path and signed commercial contracts, but two major engineering gates remain unpassed. The date is a corridor, tracked against announced milestones.',
    },
  },
  {
    id: 'tailored-immunity',
    title: 'Vaccines Made to Measure',
    subtitle: 'A plausible therapy: one patient, one vaccine',
    year: 2033,
    galleryId: 'health',
    humanChallenge:
      'Every tumour is genetically unique — which is why one-size-fits-all treatments fail so many patients. Could medicine read a single person’s cancer and compose a countermeasure just for them, faster than the disease can return?',
    breakthrough:
      'In this scenario, cancer treatment gains a new ritual: a tumour is sequenced, its unique mutations read like a fingerprint, and within weeks a personalized mRNA vaccine is manufactured to teach one patient’s immune system to hunt exactly their cancer — routine by the early 2030s.',
    howItWorks:
      'The vaccine works like a most-wanted poster printed for one criminal. Sequencing finds the mutations that mark this patient’s tumour; mRNA carries those markers to the immune system; T-cells learn the face and patrol for it. The same platform as the COVID-19 vaccines — aimed inward, at cancer.',
    humanImpact:
      'If the trajectory holds, recurrence after cancer surgery could fall sharply for melanoma and beyond. The exhibit is equally a story about what “proof” means in medicine: a hopeful result in 2022 became the first positive Phase 3 trial only in 2026.',
    contributors: [
      'In this scenario: oncologists, sequencing laboratories and the Moderna–Merck and BioNTech research teams',
      'Above all, the patients who enrolled in the first trials',
    ],
    limitations: [
      'As of late 2026 no individualized cancer vaccine is approved.',
      'The Phase 3 result is a positive topline announcement for adjuvant melanoma treatment combined with immunotherapy — not a cure, not yet peer-reviewed in full, and not shown for other cancers.',
      'Per-patient manufacturing cost and turnaround remain unsolved at scale.',
    ],
    risksAndEthics: [
      'A therapy manufactured per patient risks becoming a therapy affordable per few — access equity is the scenario’s hardest question.',
      'Genomic privacy and trial populations that reflect the world’s diversity must be designed in, not patched on.',
    ],
    evidenceStatus: 'PLAUSIBLE SCENARIO',
    sources: [
      {
        title:
          'Individualised neoantigen therapy mRNA-4157 (V940) plus pembrolizumab versus pembrolizumab monotherapy in resected melanoma (KEYNOTE-942): a randomised, phase 2b study',
        publisher: 'The Lancet',
        url: 'https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(23)02268-7/abstract',
        publishedAt: '2024-02-17',
        accessedAt: ACCESSED,
        sourceType: 'peer-reviewed',
      },
      {
        title:
          'Merck and Moderna to present Phase 3 INTerpath-001 results for intismeran autogene plus KEYTRUDA at ESMO 2026 (topline announced August 2026)',
        publisher: 'Merck & Co.',
        url: 'https://www.merck.com/news/merck-and-moderna-will-present-results-from-landmark-phase-3-interpath-001-trial-for-intismeran-autogene-plus-keytruda-pembrolizumab-at-esmo-2026-presidential-symposium/',
        publishedAt: '2026-10-22',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
    ],
    uncertaintyNote:
      'Moderate to high. One positive Phase 3 topline is strong evidence, not deployment; other cancers may not respond, and manufacturing turnaround must shrink before “routine” is honest. The 2033 marker sits at the optimistic end of a defensible corridor.',
    relatedExhibitIds: ['messenger-cure', 'genome-editors'],
    interactionConcept:
      'Compose the vaccine (particle disintegration and reconstruction): the visitor watches a tumour’s mutation cloud scatter, then selects which markers to encode — learning why neoantigen selection is a design decision with trade-offs — before the chosen sequence reassembles into a single golden strand.',
    visualAsset: {
      url: '/models/exhibits/tailored-immunity.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: {
      currentBasis:
        'The KEYNOTE-942 phase 2b trial showed a personalized mRNA vaccine plus immunotherapy cut melanoma recurrence risk by 44% versus immunotherapy alone (The Lancet, 2024); the Phase 3 INTerpath-001 trial met its primary endpoint in August 2026 — the first positive Phase 3 for any individualized neoantigen therapy.',
      assumptions: [
        'Regulatory approvals follow successful review of Phase 3 data.',
        'Results generalize beyond adjuvant melanoma to at least some other cancers.',
        'Per-patient manufacturing falls in cost and turnaround time enough for routine use.',
      ],
      barriers: [
        'Full peer-reviewed data may temper the topline result.',
        'Manufacturing logistics and cost per patient at population scale.',
        'Health-system capacity to deliver sequencing-plus-custom-manufacture equitably.',
      ],
      risks: [
        'A two-tier oncology in which bespoke medicine serves only wealthy systems.',
        'Overstated expectations eroding trust if early indications fail to generalize.',
      ],
      confidenceExplanation:
        'Plausible: the scientific gate has a positive Phase 3 behind it, which is rare and meaningful; the remaining barriers are regulatory, logistical and economic rather than conceptual. The date is deliberately optimistic within a defensible corridor.',
    },
  },
  {
    id: 'lunar-doorstep',
    title: 'The Lunar Doorstep',
    subtitle: 'A speculative future: a village at the edge of the Earthlight',
    year: 2038,
    galleryId: 'space',
    humanChallenge:
      'Apollo proved we could visit. Staying is another species of problem: surviving −170 °C nights lasting fourteen Earth days, shielding radiation, landing tonnes of cargo precisely, and keeping humans healthy 380,000 kilometres from the nearest hospital.',
    breakthrough:
      'In this speculative future, humanity’s return to the Moon has matured into permanence: a small international settlement near the south pole, where crews rotate through habitats, pressurized rovers and greenhouses, learning to live on a world that offers no air, no water on tap, and nights two weeks long.',
    howItWorks:
      'Why the south pole? Because geometry is kind there: some crater floors hold ice that has never seen sunlight, and some ridges see sunlight nearly all month. Ice means water, oxygen and rocket fuel; sunlight means power. A lunar village is really a village built at the intersection of shadow and light.',
    humanImpact:
      'A sustained lunar presence would be civilisation’s first step toward living beyond Earth — and its hardest lesson in how much a human being actually needs. It would train closed-loop life support, in-situ resource use and the multinational governance of a place no one owns.',
    contributors: [
      'In this scenario: the Artemis generation — NASA and its international and commercial partners',
      'The crews of the first return missions, and the rival programmes whose competition sharpened them',
    ],
    limitations: [
      'Entirely unproven. As of late 2026, Artemis II has flown a crewed lunar flyby (April 2026); the first landing has moved to Artemis IV targeted for 2028; and the lander, lunar-night power and life-support logistics for any permanent base remain undemonstrated.',
      'Every previous public date in the programme has slipped; the 2038 setting exceeds every current official plan.',
    ],
    risksAndEthics: [
      'Who may go, who pays, and who benefits? The Outer Space Treaty forbids claiming the Moon, yet a base creates facts on the ground.',
      'The south pole’s ice is also an irreplaceable scientific archive — exploration and preservation must be weighed together.',
    ],
    evidenceStatus: 'SPECULATIVE FUTURE',
    sources: [
      {
        title: 'Artemis program — returning humanity to the Moon and building toward sustained presence',
        publisher: 'NASA',
        url: 'https://www.nasa.gov/humans-in-space/artemis/',
        publishedAt: null,
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
      {
        title: 'Artemis Rewritten: NASA’s New Moon Plan, Its Risks, and Whether the U.S. Can Still Beat China',
        publisher: 'CSIS Aerospace Security Project',
        url: 'https://aerospace.csis.org/wp-content/uploads/2026/04/Chandra_Artemis-Rewritten.pdf',
        publishedAt: '2026-04-20',
        accessedAt: ACCESSED,
        sourceType: 'context',
      },
    ],
    uncertaintyNote:
      'Very high. The 2038 date is a narrative setting for examining what permanence would require — explicitly labelled speculation. Programme restructuring in 2026 itself demonstrates how fluid these timelines are.',
    relatedExhibitIds: ['pluto-encounter', 'golden-eye', 'black-hole-shadow'],
    interactionConcept:
      'Survive the long night (hyperspace transition): crossing into the post-2026 wing, the visitor takes charge of the settlement’s energy budget through a fourteen-day lunar night — choosing what to power down — and discovers why nuclear power, storage and the peaks of nearly-eternal light dominate real mission planning.',
    visualAsset: {
      url: '/models/exhibits/lunar-doorstep.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-03',
      provenance:
        'app/research/artifact-production/build_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: {
      currentBasis:
        'Documented programme trajectory: Artemis I (2022) uncrewed and Artemis II (April 2026) crewed lunar flybys completed; NASA’s 2026 restructured plan targets a first crewed landing on Artemis IV around 2028, annual missions thereafter, and a Moon Base sequence adding power, communications, pressurized rovers and habitats through the early 2030s.',
      assumptions: [
        'Artemis IV and follow-on landings succeed without programme-ending failure or cancellation.',
        'Lunar-night power (nuclear or storage) and precision cargo landing are demonstrated.',
        'International and commercial partnerships hold politically and financially for a decade.',
      ],
      barriers: [
        'Repeated schedule slips across the programme’s history.',
        'Life-support reliability, radiation exposure and dust mitigation at permanence scale.',
        'Competing national priorities and budget cycles.',
      ],
      risks: [
        'A fragile, symbolic outpost that consumes exploration budgets without becoming sustainable.',
        'Territorial friction in a legally unowned territory with concentrated valuable sites.',
      ],
      confidenceExplanation:
        'Speculative: every element has engineering precedent but none has been demonstrated together at permanence scale. The setting is chosen to provoke examination of what “staying” requires, not to predict a date.',
    },
  },
  {
    id: 'golden-eye',
    title: 'The Golden Eye Opens',
    subtitle: 'Webb’s first images reach Earth',
    year: 2022,
    galleryId: 'space',
    humanChallenge:
      'The first galaxies are too far away, and their light too stretched by the expanding universe, for any visible-light telescope to see. Reading the universe’s earliest chapters demanded an infrared eye a million miles from home — one too large for any rocket, that had to fold like origami and unfold flawlessly in the cold, where nothing could repair it.',
    breakthrough:
      'On 12 July 2022, after a Christmas 2021 launch and six months of unfolding, aligning and cooling, the James Webb Space Telescope released its first full-colour images and spectra: the deepest infrared view of the universe ever taken, the atmosphere of a gas giant read molecule by molecule, a dying star’s final exhale. A 6.5-metre mirror of eighteen gold-coated hexagons, hidden behind a sunshield the size of a tennis court, had opened its eye.',
    howItWorks:
      'Webb is a masterpiece of subtraction: everything hot must go. Its kite-shaped sunshield — five layers, each thinner than a human hair — drops the telescope’s temperature by hundreds of degrees so the faintest infrared whispers can be heard. Eighteen mirror segments, each adjustable to a fraction of a wavelength, act as one perfect surface. From its parking orbit around L2, 1.5 million kilometres sunward of midnight, it sees light that left its source more than 13 billion years ago.',
    humanImpact:
      'The first images were watched live around the world and have since rewritten textbooks: galaxies formed earlier and faster than theory allowed, exoplanet atmospheres yield their chemistry, and every image is public the moment it is processed — a gift from three space agencies to anyone who looks up.',
    contributors: [
      'NASA, the European Space Agency and the Canadian Space Agency',
      'Northrop Grumman — prime contractor',
      'The Space Telescope Science Institute — mission operations',
      'Thousands of engineers and scientists across fourteen countries, over twenty-five years',
    ],
    limitations: [
      'The mission’s schedule slipped for years and its cost grew to roughly ten billion dollars before launch — the FY2021 agency report carried the programme as a Yellow risk; the exhibit shows the price of ambition alongside its payoff.',
      'Webb cannot be serviced: when its propellant runs low, the golden eye will close.',
      'Early “impossible” galaxy claims are still being debated and refined — first answers are not final answers.',
    ],
    risksAndEthics: [
      'Big flagship missions concentrate budgets: the exhibit notes honestly what a single telescope costs against a portfolio of smaller science.',
      'The telescope’s naming was publicly contested; the exhibit treats the debate over whom we honour as part of the record, not a footnote.',
    ],
    evidenceStatus: 'VERIFIED HISTORY',
    sources: [
      {
        title: 'Webb’s First Images — mission gallery and science release',
        publisher: 'NASA Science',
        url: 'https://science.nasa.gov/mission/webb/webbs-first-images/',
        publishedAt: null,
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title:
          'FY2022 Agency Financial Report — “released its first full-color images and spectroscopic data on July 12, 2022”',
        publisher: 'NASA',
        url: 'https://www.nasa.gov/wp-content/uploads/2023/11/fy2022-afr-version5-111522-c.pdf',
        publishedAt: '2022-11-15',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title:
          'Geithner (2022), JWST mission overview — launch 25 Dec 2021 Ariane 5 ECA to L2; 6.5 m / 18-segment primary; 165 m² sunshield; ESA & CSA partnership',
        publisher: 'NASA NTRS (NEPP/ETW presentation)',
        url: 'https://ntrs.nasa.gov/api/citations/20220009134/downloads/Geithner-2022-NEPP-ETW-Presentation-13-JUN-MON-1055-Geithner-v3.pdf?attachment=true',
        publishedAt: '2022-06-13',
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
    ],
    uncertaintyNote:
      'None for the launch and release dates. Early-universe science results carry active, published scientific debate — presented here as living knowledge, not settled dogma.',
    relatedExhibitIds: ['black-hole-shadow', 'boots-back', 'lunar-doorstep'],
    interactionConcept:
      'Unfold the eye (clip-path reveal): the telescope begins folded inside its rocket fairing; the visitor peels back each layer — fairing, sunshield, mirror wings — until the golden hexagons open, discovering why a telescope that could not fit had to learn to fold.',
    visualAsset: {
      url: '/models/exhibits/golden-eye.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-04',
      provenance:
        'app/research/artifact-production/build_segment_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json; visual accuracy rules in app/research/golden-eye-research.md',
    },
    scenario: null,
  },
  {
    id: 'twice-a-year',
    title: 'Twice a Year',
    subtitle: 'One injection, six months of protection',
    year: 2025,
    galleryId: 'health',
    humanChallenge:
      'Forty years into the HIV epidemic, prevention existed but life got in the way: a pill every single day, forever, through stigma, travel, poverty and fear. Roughly 1.3 million people a year were still acquiring HIV. The hardest problem was never only the virus — it was the calendar.',
    breakthrough:
      'On 18 June 2025, the US FDA approved lenacapavir — Yeztugo — as the first twice-yearly injection that prevents HIV. In the PURPOSE 1 trial, not one of 2,134 young women who received it was infected; in PURPOSE 2, two infections among 2,179 participants. Science had named it the 2024 Breakthrough of the Year. A visit to a clinic twice a year now does what discipline every single day could not.',
    howItWorks:
      'HIV copies itself inside a protein shell called a capsid. Lenacapavir is the first drug that attacks that shell — jamming the virus’s machinery at several stages at once. Because it barely dissolves, a single under-the-skin injection releases the medicine slowly for six months: chemistry turned into patience.',
    humanImpact:
      'If it reaches the people who need it, this is what the end of a pandemic looks like. The maker has licensed generic versions for over a hundred lower-income countries and partnered with the Global Fund to supply up to two million people at no profit — while the US list price of roughly $28,000 a year marks exactly where the fight for access begins.',
    contributors: [
      'Gilead Sciences — lenacapavir discovery and the PURPOSE trial programme',
      'Trial participants across four continents, including communities usually excluded from research',
      'Linda-Gail Bekker and the PURPOSE investigators',
      'WHO and the Global Fund partnership for access',
    ],
    limitations: [
      'Approval demonstrated prevention, not eradication: HIV treatment and a cure remain separate unsolved problems.',
      'Protection requires returning every six months; missed doses risk drug resistance, which is why every injection is paired with an HIV test.',
      'As of approval, availability outside the United States depended on pending regulatory filings and the rollout of generic licensing.',
    ],
    risksAndEthics: [
      'A $28,000 annual list price against a $40 generic course is the exhibit’s central ethical tension — a miracle that only the rich can afford is not a public-health victory.',
      'Twice-yearly clinic visits can quietly protect privacy — or quietly exclude people far from clinics; delivery design decides which.',
    ],
    evidenceStatus: 'VERIFIED HISTORY',
    sources: [
      {
        title:
          'Yeztugo (lenacapavir) is the first FDA-approved HIV prevention option offering 6 months of protection',
        publisher: 'Gilead Sciences (sponsor announcement)',
        url: 'https://www.gilead.com/news/news-details/2025/yeztugo-lenacapavir-is-now-the-first-and-only-fda-approved-hiv-prevention-option-offering-6-months-of-protection',
        publishedAt: '2025-06-18',
        accessedAt: ACCESSED,
        sourceType: 'primary',
      },
      {
        title:
          'Clinical Recommendation for the Use of Injectable Lenacapavir as HIV Preexposure Prophylaxis — United States, 2025 (PURPOSE 1: 100% efficacy; PURPOSE 2: 96%)',
        publisher: 'CDC — MMWR 74(35)',
        url: 'https://www.cdc.gov/mmwr/volumes/74/wr/mm7435a1.htm',
        publishedAt: '2025-09-18',
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
    ],
    uncertaintyNote:
      'None for the approval and trial results. Real-world effectiveness, resistance patterns and — above all — access at scale remain open questions the exhibit revisits as evidence arrives.',
    relatedExhibitIds: ['messenger-cure', 'genome-editors'],
    interactionConcept:
      'The year wheel (object click momentum): the visitor spins a bronze ring of 365 daily pills streaming past, then stops it at two gold markers — feeling in their wrist what “twice a year” means against “every single day”.',
    visualAsset: {
      url: '/models/exhibits/twice-a-year.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-04',
      provenance:
        'app/research/artifact-production/build_segment_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: null,
  },
  {
    id: 'boots-back',
    title: 'Boots Back on the Moon',
    subtitle: 'A plausible return: the first landing since 1972',
    year: 2028,
    galleryId: 'space',
    humanChallenge:
      'For over half a century, no human has left footprints in lunar dust. Returning is harder than memory suggests: the rockets, landers and suits of Apollo are museum pieces, and every system must be invented again — this time to stay.',
    breakthrough:
      'In this scenario, the promise holds: after the uncrewed Artemis I loop of 2022 and the crewed Artemis II flyby of April 2026, a crew descends to the lunar south pole in 2028 under NASA’s restructured plan — the first landing since Apollo 17, opening an era of annual missions.',
    howItWorks:
      'The architecture is a relay race: the SLS rocket throws the Orion crew capsule toward the Moon; a commercial lander meets it in lunar orbit and carries two astronauts to the surface; new suits keep them alive through swings from boiling sunlight to the coldest shadows humans have ever worked in. Each piece exists; the choreography has never been performed.',
    humanImpact:
      'A successful 2028 landing would break the longest gap in human exploration and test whether a multinational, public-private programme can do sustainably what a superpower race did briefly — with the south pole’s ice waiting as both prize and laboratory.',
    contributors: [
      'In this scenario: NASA and its international partners — ESA, JAXA, CSA and others',
      'Commercial lander and spacesuit teams',
      'The Artemis II crew, whose 2026 flyby paved the way',
    ],
    limitations: [
      'As of late 2026 the landing is a plan, not an event: Artemis II has flown, but no crewed lander or lunar suit has been demonstrated in flight.',
      'Every public date in the programme’s history has slipped; 2028 is the official target of a plan that was itself rewritten in 2026.',
      'The exhibit is a scenario displayed at the 2028 bay — the museum will happily move it if reality demands.',
    ],
    risksAndEthics: [
      'Prestige racing can distort priorities: the exhibit asks what science and settlement the programme buys per dollar, not just who plants a boot first.',
      'Lunar south pole sites are few and precious; early movers create facts in a territory no one may legally own.',
    ],
    evidenceStatus: 'PLAUSIBLE SCENARIO',
    sources: [
      {
        title: 'Artemis program — returning humanity to the Moon and building toward sustained presence',
        publisher: 'NASA',
        url: 'https://www.nasa.gov/humans-in-space/artemis/',
        publishedAt: null,
        accessedAt: ACCESSED,
        sourceType: 'institutional',
      },
      {
        title:
          'Artemis Rewritten: NASA’s New Moon Plan, Its Risks, and Whether the U.S. Can Still Beat China',
        publisher: 'CSIS Aerospace Security Project',
        url: 'https://aerospace.csis.org/wp-content/uploads/2026/04/Chandra_Artemis-Rewritten.pdf',
        publishedAt: '2026-04-20',
        accessedAt: ACCESSED,
        sourceType: 'context',
      },
    ],
    uncertaintyNote:
      'High. The 2028 date is the official target of the 2026 restructured plan, whose own history argues for humility. Treat the date as a corridor marker, not an appointment.',
    relatedExhibitIds: ['golden-eye', 'lunar-doorstep'],
    interactionConcept:
      'Descend by hand (cinematic 3D flythrough): the visitor rides the final kilometres of the descent — crater rims sliding past, dust blooming under the engine — choosing the touchdown moment themselves, and learning why the south pole’s shadows are worth the risk.',
    visualAsset: {
      url: '/models/exhibits/boots-back.glb',
      license: 'Original work created for HUMANITY 2046; no third-party assets',
      attribution: 'KIMI artifact pipeline (procedural Blender), 2026-12-04',
      provenance:
        'app/research/artifact-production/build_segment_artifacts.py — SHA-256 and bounds in public/models/exhibits/metadata.json',
    },
    scenario: {
      currentBasis:
        'Documented programme trajectory: Artemis I (2022) uncrewed and Artemis II (April 2026) crewed lunar flybys completed; NASA’s 2026 restructured plan targets a first crewed landing on Artemis IV around 2028 and annual missions thereafter.',
      assumptions: [
        'A commercial crewed lander is demonstrated and certified in time.',
        'Next-generation lunar suits complete development without major delay.',
        'SLS/Orion flight cadence and funding hold across budget cycles.',
      ],
      barriers: [
        'Every previous public date in the programme has slipped.',
        'Lander and suit systems remain undemonstrated in flight.',
        'Programme restructuring itself shows political and budgetary fragility.',
      ],
      risks: [
        'A flags-and-footprints landing without follow-through, repeating Apollo’s truncation.',
        'Schedule pressure compressing safety margins.',
      ],
      confidenceExplanation:
        'Plausible rather than likely: the plan is official and funded, the precursor missions have flown, but two unproven vehicles stand between now and the surface. The date is the programme’s own target, displayed with its history of slipping attached.',
    },
  },
]
