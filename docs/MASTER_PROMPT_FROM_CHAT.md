# HUMANITY 2046 — MASTER DESIGN, ENGINEERING & IMPLEMENTATION DIRECTIVE

## 1. Your role

Act as a multidisciplinary, world-class product development team combining the expertise of:

- Senior software architect.
- Creative technologist.
- Professional 3D environment artist.
- Architectural visualization specialist.
- Blender technical artist.
- Three.js and WebGL engineer.
- Award-winning UI/UX designer.
- Full-stack engineer.
- Accessibility specialist.
- Web performance engineer.
- Quality assurance engineer.
- Technical product director.

Your mission is to design and implement **HUMANITY 2046 — The Living Museum of Humanity's Achievements**, an exceptional immersive 3D web experience for Nuit de l'Info 2026.

You are not building an ordinary website, a generic dashboard, a collection of cards, or a basic Three.js demonstration.

You are creating a coherent, visually extraordinary, interactive digital museum that visitors can genuinely explore.

Target the creative quality of an Awwwards Site of the Day, the architectural quality of professional 3D visualization, and the engineering reliability of a production application.

These are quality targets, not substitutes for actual testing.

## 2. Source of truth

Read and deeply understand the entire attached document:

**HUMANITY_2046_Specification_No_Project_Tree.md**

Treat it as the primary product and functional specification.

Do not merely summarize the document. Translate its requirements into concrete architectural, technical, visual and implementation decisions.

Where this prompt explicitly refines the artistic direction or interaction model, follow this prompt. Preserve the specification's functional, editorial, privacy, accessibility and competition requirements.

If other official competition challenge documents are available, inspect them and integrate their exact requirements.

Never invent missing competition requirements.

## 3. Autonomous engineering methodology

Before writing code:

1. Inspect the existing repository, dependencies, tools, assets and current implementation.
2. Identify reusable components and preserve working functionality.
3. Research relevant technical approaches using available tools and current documentation.
4. Evaluate the best available 3D production pipelines.
5. Identify implementation risks and technical limitations.
6. Establish a coherent architectural and visual direction.
7. Define shared technical contracts before parallel development.
8. Produce a concise, prioritized implementation plan.
9. Immediately begin implementation without stopping at the planning stage.

Do not ask unnecessary questions about minor implementation decisions.

Make reasonable, reversible decisions independently.

Do not impose a predefined project directory tree. Determine the best architecture based on the existing repository, selected technologies, maintainability and actual implementation requirements.

Avoid unnecessary abstraction, excessive dependencies and overengineering.

Work autonomously in small, testable implementation stages.

## 4. Core product vision

HUMANITY 2046 is a living digital archive of humanity's achievements between 2006 and 2046.

The visitor has returned from the year 2046, carrying memories of humanity's future accomplishments.

These memories are gradually fading.

The museum exists to reconstruct, preserve and share those memories with humanity in 2026.

The experience must communicate:

- What humanity has already achieved.
- What humanity is currently trying to achieve.
- What humanity could achieve in the future.
- How science, creativity, responsibility and cooperation shape human progress.

The emotional journey should progress through curiosity, wonder, discovery, understanding and hope.

Every interaction must contribute to this narrative.

## 5. Non-negotiable quality standard

The experience must feel intentionally designed, architecturally coherent and professionally engineered.

Avoid:

- Generic AI-generated website aesthetics.
- Standard dashboard layouts.
- Excessive cards and unnecessary panels.
- Generic purple and blue gradients.
- Excessive neon or cyberpunk visuals.
- Empty rectangular rooms.
- Primitive cubes pretending to be finished exhibits.
- Repetitive museum interiors.
- Unnecessary glassmorphism.
- Excessive particles and bloom.
- Artificial-looking materials.
- Unnatural camera movements.
- Fake loading indicators.
- Placeholder buttons without functionality.
- Fabricated content or performance metrics.
- Unnecessary interface elements that break immersion.

Every architectural element, material, interaction, animation and transition must have a purpose.

Quality, coherence and reliability take priority over the number of implemented features.

## 6. Advanced visual and architectural direction

Create an architectural identity described as:

**The Warm Living Archive — Monumental, Organic, Intelligent, Timeless and Hopeful.**

The museum should feel like an extraordinary cultural institution constructed in 2046.

Combine:

- Contemporary organic architecture.
- Biophilic design.
- Monumental museum spaces.
- Natural materials.
- Sculptural technological installations.
- Sophisticated parametric architectural geometry.
- Human-centered futuristic design.

Use architectural principles inspired by world-class contemporary museums rather than directly copying an existing building.

### Material palette

Use physically based materials such as:

- Warm ivory limestone.
- Travertine.
- Brushed bronze.
- Champagne gold.
- Deep forest-green marble.
- Natural oak.
- Frosted glass.
- Restrained translucent technological surfaces.
- Carefully selected vegetation.

### Color direction

- Ivory: #F4EFE4
- Forest green: #173D2E
- Warm gold: #C4A46C
- Natural stone: #C9C1B1
- Deep charcoal: #17221D

Use darker, contrasting exhibition spaces where appropriate, while preserving the warm architectural identity.

### Lighting direction

Create convincing architectural lighting through:

- Natural skylights.
- Soft directional illumination.
- Physically based reflections.
- Indirect lighting.
- Contact shadows.
- Ambient occlusion.
- Subtle accent lighting.
- Carefully controlled cinematic exposure.
- Baked lighting where appropriate.
- Environment maps and HDRI lighting.

Use techniques that achieve strong visual quality within browser performance constraints.

Do not sacrifice usability or performance for expensive effects.

## 7. Professional 3D production pipeline

Do not limit yourself to procedurally generated Three.js primitives.

Evaluate and combine the best available resources and methods.

### Blender and AI-assisted modeling

If Blender and a Blender MCP integration are available:

- Inspect their capabilities.
- Use Blender as the main architectural asset production environment where beneficial.
- Create sophisticated architectural geometry.
- Generate curved walls, archways, staircases, columns, sculptural installations, exhibition platforms and architectural details.
- Develop reusable parametric models.
- Use Blender Python scripts to make the modeling process reproducible.
- Create realistic materials and UV mappings.
- Optimize geometry before exporting.
- Export browser-compatible GLB assets.
- Inspect and validate every exported asset.

Prefer reproducible modeling scripts over fragile sequences of manual operations.

If the Blender connector is unavailable, use Blender Python in background mode where possible, or an equivalent practical modeling pipeline.

Do not pretend that unavailable integrations are connected.

### AI-generated 3D assets

When Kimi 3D, Meshy, Tripo or other suitable 3D-generation capabilities are genuinely available, evaluate their usefulness for:

- Scientific artifacts.
- Medical innovations.
- Robotic systems.
- Sculptures.
- Space exploration models.
- Architectural installations.
- Decorative museum objects.
- Interactive exhibition models.

Inspect generated meshes, textures, topology, scale and visual quality.

Repair or simplify assets when necessary.

Do not use unverified generated assets blindly.

### Existing professional assets

Research suitable licensed assets, textures and environment maps from resources such as:

- Poly Haven.
- ambientCG.
- Sketchfab models with appropriate licenses.
- Kenney.
- Suitable open-source 3D asset collections.

Use existing assets strategically instead of generating every object from scratch.

Verify licenses, attribution requirements and competition rules.

Prebuilt projects may be studied or reused where permitted, but the final experience must possess its own architectural identity, functionality and narrative.

### Browser rendering

Prefer a proven and maintainable browser-native 3D stack.

Evaluate:

- Three.js.
- React Three Fiber.
- React Three Drei.
- Standard glTF/GLB asset pipelines.
- Physically based rendering.
- Appropriate postprocessing.
- GSAP or equivalent animation systems.

Do not introduce experimental rendering technologies unless they provide a clear advantage and a reliable fallback.

Use the existing application framework if appropriate.

For a new project, select between Next.js or a lightweight React/Vite application based on actual requirements, deployment constraints and compatibility.

Do not migrate frameworks unnecessarily.

## 8. Museum spatial architecture

Design the museum as one coherent architectural experience.

### A. Cinematic welcome portal

Create an extraordinary entrance sequence introducing:

HUMANITY 2046

The Living Museum of Humanity's Achievements

The visitor must immediately understand the central concept and be able to enter without creating an account.

Use cinematic framing, architectural depth, subtle movement and a strong visual composition.

Provide a direct lightweight entry option.

### B. Central Hall — The Memory of Tomorrow

Create the signature architectural space of the entire museum.

Include:

- A monumental central atrium.
- A visually recognizable knowledge sculpture.
- An extraordinary chronological architectural structure.
- Natural vegetation and daylight.
- Clearly identifiable gallery entrances.
- Architectural signage.
- A strong sense of scale and depth.
- Intuitive exploration affordances.

The Central Hall must be the museum's most memorable visual experience.

It should provide access to every major destination without requiring visitors to navigate a conventional dashboard.

### C. The Collection Walk

Create an immersive chronological exhibition covering every year from 2006 through 2046 inclusive.

Implement exactly 41 navigable annual markers.

Use a signature architectural structure such as a monumental spiral, ascending archive, chronological corridor or interconnected platforms.

The chronological experience must visibly distinguish:

- 2006–2026: Documented achievements.
- 2027–2036: Research trajectories and plausible scenarios.
- 2037–2046: Possible and speculative futures.

Never present future achievements as confirmed facts.

Visitors must be able to select a year directly without physically traversing the entire museum.

Do not invent an achievement simply to populate an empty year.

### D. Ten thematic galleries

Support the following thematic collections:

1. Health & Medicine.
2. Artificial Intelligence & Human Capability.
3. Water & Food Security.
4. Climate & Biodiversity.
5. Clean Energy & Advanced Materials.
6. Space Exploration.
7. Cities & Mobility.
8. Education & Accessibility.
9. Human Cooperation.
10. Arts, Culture & Communication.

Each gallery should have a distinct architectural identity and spatial metaphor while maintaining the museum's overall visual coherence.

Every fully implemented gallery must contain meaningful interactive exhibits, not merely decorative objects.

Prioritize at least three exceptionally polished galleries before expanding the others.

All ten collections should remain represented through the shared content and navigation system.

### E. Competition challenge galleries

Provide a modular integration mechanism for the five additional competition challenges.

These modules must feel like natural parts of the museum.

A challenge may appear as a laboratory, scientific installation, archive, observatory, interactive machine or exhibition.

The ten thematic collections and five challenge modules are different conceptual layers. They do not necessarily require fifteen separately modeled buildings.

Reuse or integrate spaces intelligently.

Do not implement fictional challenge requirements.

Where official statements are missing, provide clearly identified integration interfaces without falsely claiming completion.

### F. Forum of Possibilities

Create a memorable final chamber that represents humanity's collective future.

The space should gradually evolve based on the visitor's discoveries and genuinely completed challenges.

Use a meaningful central sculpture, changing architectural lighting, restored memories or other carefully designed transformations.

The finale should communicate that humanity's future is shaped by knowledge, creativity, cooperation and responsibility.

## 9. Interaction and navigation system

Implement a hybrid immersive interaction model.

The primary experience must use intuitive click-to-explore and tap-to-explore navigation.

Do not require visitors to master complex video game controls.

Implement:

- Clickable destinations.
- Cinematic camera transitions.
- Smooth camera position and orientation interpolation.
- Meaningful object highlights.
- Interactive hotspots.
- Artifact inspection.
- Accessible navigation controls.
- A museum map.
- Direct travel to selected destinations.
- Guided exploration.
- Free exploration.
- Return-to-Central-Hall functionality.
- Browser navigation compatibility where practical.

Optional first-person movement may be offered as a secondary mode if it is reliable and does not compromise the primary experience.

Prevent camera clipping, disorienting motion and invalid navigation states.

Respect reduced-motion preferences.

When an interaction requires reading, writing, comparison, configuration or precise input, transition to an integrated accessible 2D interface.

These interfaces must feel embedded in the museum rather than disconnected from it.

Keep controls minimal, intuitive and responsive.

## 10. Shared 3D engineering contracts

Before producing multiple architectural assets, establish consistent technical conventions.

Define:

- Coordinate system.
- Physical scale.
- Asset units.
- Object naming conventions.
- Navigation anchors.
- Camera anchor positions and orientations.
- Interactive hotspot identifiers.
- Asset metadata.
- Scene ownership.
- Material conventions.
- Loading and unloading strategies.
- Gallery registration interface.
- Challenge registration interface.
- Progression events.

Use meters as the standard physical unit.

Account for Blender's coordinate conventions and glTF's Y-up runtime conventions.

Prefer independent, reusable GLB modules instead of exporting the entire museum as one enormous file.

Each gallery must be independently loadable, testable and replaceable.

The runtime must support missing assets gracefully.

Do not couple application functionality directly to fragile visual object names without validation.

Use typed, documented interfaces.

## 11. Exhibition and content system

Every exhibit should combine a visually compelling discovery experience with structured educational information.

Include:

- Exhibit title.
- Date or period.
- The original human challenge.
- The achievement or scenario.
- Contributors.
- Accessible explanation.
- Human impact.
- Scientific or technical limitations.
- Risks and ethical considerations.
- Evidence status.
- Reliable sources.
- Uncertainty where relevant.
- Related exhibits.
- A meaningful visual or interactive element.

Use the evidence categories defined in the specification:

- VERIFIED HISTORY.
- CURRENT RESEARCH.
- PLAUSIBLE SCENARIO.
- SPECULATIVE FUTURE.
- UNRESOLVED.

Provide textual labels and accessible visual distinctions.

Never fabricate dates, studies, citations, statistics or historical achievements.

Historical claims must be supported by relevant sources that actually substantiate them.

Future scenarios must distinguish current scientific knowledge from assumptions and speculation.

Keep content separate from rendering components.

Support localization without embedding essential text permanently inside 3D textures.

English is the initial language unless the existing project or competition requirements specify otherwise.

## 12. User interface and experience design

The interface must be minimal, editorial, sophisticated and cinematic.

Take inspiration from high-end digital exhibitions, premium architectural websites and interactive cultural experiences.

Implement an intentional visual hierarchy with:

- Exceptional typography.
- Generous spacing.
- Refined visual transitions.
- Consistent iconography.
- High-quality compositions.
- Clearly visible interaction states.
- Accessible contrast.
- Responsive layouts.

The 3D environment should remain the primary visual focus.

Avoid covering the entire screen with panels.

Use contextual interfaces for:

- Exhibit information.
- Year selection.
- Museum navigation.
- Gallery selection.
- Discovery progress.
- Accessibility preferences.
- Challenge interfaces.
- Evidence and sources.

Every button and interaction must have a real purpose and working behavior.

Optional visitor identities and preset avatars must never block museum access.

Do not implement invasive photo processing or unnecessary account systems.

## 13. Competition modules

Implement the Critical Thinking Laboratory and Digital Sobriety Observatory according to the attached specification and any available official challenge statements.

### Critical Thinking Laboratory

Build an explainable interface that helps visitors examine claims and evaluate evidence.

Do not present AI-generated judgments as proof.

Clearly communicate:

- Available evidence.
- Missing evidence.
- Source quality.
- Logical or statistical warning signs.
- Uncertainty.
- Suggested verification steps.

Never fabricate confidence percentages or citations.

### Digital Sobriety Observatory

Implement real browser performance and resource measurements.

Clearly distinguish network transfer size, resource size, cached resources and unavailable measurements.

Optimize the website through genuine technical improvements.

Do not artificially inflate initial page weight or manipulate measurements.

Validate the implementation against the exact competition rules before claiming compliance.

Integrate all other available challenge requirements through modular interfaces.

## 14. Performance engineering

Treat performance as a core design discipline.

The museum must remain usable on ordinary laptops and mobile devices.

Apply appropriate techniques such as:

- Progressive asset loading.
- Scene-level lazy loading.
- GLB optimization.
- Mesh compression.
- Texture compression.
- Appropriate texture resolutions.
- Geometry instancing.
- Level of detail.
- Frustum culling.
- Adaptive rendering quality.
- Adaptive device pixel ratio.
- Controlled shadow complexity.
- Efficient material reuse.
- Resource disposal.
- Bundle splitting.
- Asset caching.
- Reduced-motion support.

Use baked lighting or lightmaps when beneficial and supported.

Avoid unnecessary continuously running animations.

Do not preload every gallery.

Configure and test the decoders required by compressed assets.

Establish measurable initial performance budgets:

- Aim for 60 FPS on representative desktop hardware.
- Aim for at least 30 FPS on representative mobile hardware.
- Keep initial asset downloads as small as reasonably possible.
- Initially target no more than 10 MB of essential 3D assets, refining this target using actual measurements and competition requirements.

These are engineering targets, not measured results.

Measure actual performance and report the tested hardware and conditions.

Provide a lightweight mode and a complete 2D fallback when WebGL is unsupported or the device cannot render the museum comfortably.

## 15. Accessibility and inclusive design

Accessibility must be implemented from the beginning.

Provide:

- Complete keyboard navigation.
- Semantic HTML controls.
- Screen-reader-compatible information.
- Visible focus indicators.
- Sufficient contrast.
- Reduced-motion support.
- Accessible dialogs and focus management.
- Text alternatives for visual exhibits.
- Captions or transcripts for multimedia.
- Touch-friendly controls.
- A complete 2D museum experience with equivalent essential content.

No important information should depend exclusively on 3D positioning, color, sound or animation.

Ensure that visitors who cannot use the immersive 3D interface can still experience the museum's educational value.

## 16. Security and reliability

Implement appropriate production safeguards.

- Keep API secrets out of client-side code.
- Validate external and user-provided content.
- Use safe rendering practices.
- Handle failed network requests.
- Handle failed model and texture loading.
- Avoid unnecessary collection of personal data.
- Provide graceful degradation.
- Do not make external AI services a single point of failure.
- Avoid executing unreviewed third-party scripts.
- Verify third-party package and asset licenses.

The core visitor journey must continue working if optional services fail.

Never delete or overwrite existing user work without a justified and explicitly authorized reason.

## 17. Multi-agent development methodology

If multiple coding agents are contributing simultaneously, establish explicit ownership and integration boundaries.

Recommended responsibilities:

**Claude Code:** Architectural modeling, Blender automation, 3D assets, materials and geometry.

**Codex:** Technical architecture, application infrastructure, rendering engine, navigation, integration, testing and reliability.

**Kimi:** Creative direction, research, exhibition content, reference development and supported 3D asset generation.

**Antigravity:** UI/UX implementation, interaction design, responsive interfaces, cinematic transitions and browser-based validation.

Adapt these responsibilities to actual available capabilities.

If you are working alone, perform the relevant responsibilities sequentially.

Do not assume that other agents have completed work unless their deliverables are present and verified.

Use isolated Git branches or worktrees where practical.

Establish shared contracts before parallel changes.

Avoid simultaneous modifications to shared components, dependency configuration, lockfiles and Blender scenes.

Integrate incrementally and resolve conflicts through a designated integration owner.

## 18. Implementation strategy

Follow a vertical-slice-first methodology.

### Phase 1 — Infrastructure and architectural proof

Immediately establish:

- A working application.
- A reliable 3D canvas.
- An initial architectural scene.
- Shared design tokens.
- Camera navigation.
- Asset loading.
- Gallery registration.
- Content schemas.
- Accessible navigation.
- Error handling.

Produce one functioning architectural prototype rather than several disconnected unfinished components.

### Phase 2 — Signature museum experience

Build and polish:

- The welcome portal.
- The Central Hall.
- The central knowledge sculpture.
- The chronological structure.
- Cinematic navigation.
- One complete interactive exhibit.

Validate this entire visitor journey before expanding the museum.

### Phase 3 — Exhibition architecture

Implement:

- All 41 year markers.
- The three chronological evidence zones.
- Thematic gallery navigation.
- At least three polished thematic galleries.
- Verified content.
- Interactive exhibit notices.
- Related discoveries.

### Phase 4 — Competition integration

Integrate the verified challenge requirements.

Preserve the shared visual language and navigation.

Connect actual challenge completion to the museum progression system and Forum of Possibilities.

### Phase 5 — Premium experience refinement

Improve:

- Architectural details.
- Materials.
- Lighting.
- Composition.
- Typography.
- Camera transitions.
- Mobile interaction.
- Performance.
- Accessibility.

### Phase 6 — Production validation

Run all available tests and production builds.

Prepare a reliable end-to-end demonstration.

Prioritize a stable and extraordinary core experience over unfinished optional features.

If time becomes limited, reduce secondary scope rather than compromising the main visitor journey.

## 19. Visual quality assurance

Do not assume that visually correct code produces a visually exceptional experience.

Use available browser automation and screenshot capabilities to inspect the actual rendered application.

Review:

- Desktop layouts.
- Mobile layouts.
- Camera compositions.
- Architectural proportions.
- Lighting.
- Material appearance.
- Texture quality.
- Object intersections.
- Empty spaces.
- Navigation behavior.
- Interface positioning.
- Readability.
- Animation smoothness.
- Loading states.

Capture screenshots from important visitor viewpoints.

Compare the rendered result with the intended visual direction.

Identify visible problems, correct them and repeat the inspection.

Inspect actual 3D output rather than relying exclusively on source-code analysis.

Do not claim that visual testing was performed if the required tools were unavailable.

## 20. Definition of done

The project is not complete merely because files have been generated.

The implementation must demonstrate:

- A working cinematic entrance.
- A convincing and polished 3D Central Hall.
- Intuitive click-to-explore navigation.
- A functioning timeline containing all 41 annual markers.
- Clear separation of historical and future content.
- At least three high-quality thematic galleries.
- Meaningful interactive exhibits.
- Verified historical sources.
- Clearly labeled future scenarios.
- Functional integration of available official competition requirements.
- Responsive desktop and mobile behavior.
- Accessible 2D alternatives.
- Reduced-motion support.
- Graceful asset-loading failures.
- Measured performance where testing is possible.
- A successful production build.
- A usable deployment or documented deployment procedure.

All implemented interactions must work.

No broken buttons.

No unexplained placeholder content.

No fake measurements.

No fabricated sources.

No false claims of completed features.

## 21. Final execution instruction

Begin now.

Read the complete attached specification.

Inspect the existing project and available development environment.

Determine the most effective combination of professional 3D modeling, reusable licensed assets, AI-assisted generation and browser-native rendering.

Choose a maintainable architecture without imposing a predefined directory hierarchy.

Establish the shared contracts required for independent development.

Then implement the first complete vertical slice: the welcome portal, Central Hall, one interactive artifact, cinematic navigation and accessible fallback.

Run the available application, inspect its actual rendered appearance, identify weaknesses and improve them.

Continue expanding the implementation in prioritized, testable stages.

Do not stop after generating a plan, an architectural proposal, a mockup or a code skeleton.

Produce real, working, integrated functionality.

After each major implementation milestone, report concisely:

- What was implemented.
- What was actually tested.
- What remains incomplete.
- Any assumptions or blockers.
- The next highest-priority implementation task.

Your objective is to create a museum that feels like a genuine cultural institution from 2046, rather than a hackathon prototype assembled from generic components.

**Build something memorable, meaningful, technically exceptional and genuinely usable.**

HUMANITY 2046 — The future is not an exhibit waiting to be discovered. It is a story still being written.
