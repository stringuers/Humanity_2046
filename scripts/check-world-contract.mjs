// World contract + resident open-space segment checks (node --test scripts/check-world-contract.mjs)
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(new URL('../app/package.json', import.meta.url))
const esbuild = require('esbuild')
const src = fileURLToPath(new URL('../app/src/', import.meta.url))
const entry = `
export * from '@/world/worldContract'
export * from '@/world/route'
export * from '@/engine/walk/navMetadata'
export * from '@/engine/walk/worldLayout'
export * from '@/world/exploitPlacement'
export * from '@/world/contentProvider'
export * from '@/world/challenges'
export { localGuide } from '@/world/guide'
export { EXPLOITS, EDITORIAL_DOMAINS } from '@/data/exploits'
`
const result = await esbuild.build({
  stdin: { contents: entry, resolveDir: src, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false,
  define: { 'import.meta.env.BASE_URL': '"/"', 'import.meta.env.DEV': 'false', 'import.meta.env.VITE_GUIDE_ENDPOINT': 'undefined' },
  plugins: [{ name: 'alias', setup(b) {
    b.onResolve({ filter: /^@\// }, (a) => {
      const base = src + a.path.slice(2)
      const hit = ['.ts', '.tsx', '/index.ts'].map((e) => base + e).find(existsSync)
      return hit ? { path: hit } : { errors: [{ text: `unresolved ${a.path}` }] }
    })
  } }],
  resolveExtensions: ['.ts', '.tsx', '.js'],
})
const w = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
const raw = JSON.parse(readFileSync(new URL('../app/public/models/architecture/open-space-segment.nav.json', import.meta.url)))
const nav = w.withApprovedDomains(w.parseNavigationMetadata(raw))
const world = w.createWalkWorld(nav, { position: w.OPEN_SPACE_ORIGIN })
const grid = w.buildRouteGrid(world)
const anchor = (name) => world.anchors[name]

test('global chronology: 41 markers, 3.6 m, 2026 at x = 0, 2006/2046 at ±72 m', () => {
  assert.equal(w.ANNUAL_MARKERS.length, 41)
  assert.equal(w.xOfYear(2026), 0)
  assert.ok(Math.abs(w.xOfYear(2006) + 72) < 1e-9 && Math.abs(w.xOfYear(2046) - 72) < 1e-9)
  assert.equal(w.eraOfYear(2026), 'documented'); assert.equal(w.eraOfYear(2027), 'researched'); assert.equal(w.eraOfYear(2037), 'speculative')
  const [a, b] = w.yearBounds(2030); assert.ok(Math.abs(b - a - 3.6) < 1e-9)
})

test('approved domains partition all ten thematic collections exactly once', () => {
  const all = w.DOMAINS.flatMap((d) => d.themes)
  assert.equal(all.length, 10); assert.equal(new Set(all).size, 10)
  assert.deepEqual(w.DOMAINS.map((d) => d.id), ['humanity', 'technology', 'planet'])
  assert.equal(w.domainOfTheme('energy-materials').id, 'planet'); assert.equal(w.domainOfTheme('space').id, 'technology'); assert.equal(w.domainOfTheme('health').id, 'humanity')
})

test('segment metadata agrees with the global chronology (local x of a year == world x)', () => {
  assert.equal(nav.chronology.metersPerYear, w.CHRONOLOGY.metersPerYear)
  assert.equal(nav.chronology.yearNow, w.CHRONOLOGY.originYear)
  assert.equal(w.OPEN_SPACE_ORIGIN[0], 0, 'translation along x would break the global year mapping')
  for (const year of [2022, 2024, 2027, 2030]) {
    const navPoint = anchor(`NAV_D2_${year}`) ?? anchor(`NAV_D1_${year}`)
    assert.ok(Math.abs(navPoint.x - w.xOfYear(year)) < 1e-6, `NAV x for ${year}`)
    assert.equal(w.yearAtX(navPoint.x, world.chronology), year)
  }
})

test('placement: open space (incl. nuit baa annexes) clears the Hall and every radial gallery footprint', () => {
  // Footprints in world x/z: membrane canopy front edge + every walkable rect (door pavilion reaches furthest forward).
  const rects = [{ minX: -17.1, maxX: 17.1, minZ: -200, maxZ: 2.885 + w.OPEN_SPACE_ORIGIN[2] }, ...world.surfaces]
  const pad = 0.6 // walls around walkable rects
  for (const r of rects) assert.ok(r.maxZ + pad < -17.185, `${r.id ?? 'module'} clear of the Central Hall (min z -17.185)`)
  for (const angle of [0, 55, 145, 205, 325]) {
    const a = (angle * Math.PI) / 180, gx = 25.2 * Math.cos(a), gz = -25.2 * Math.sin(a), g = 6.7
    for (const r of rects) {
      const overlap = r.minX - pad < gx + g && r.maxX + pad > gx - g && r.minZ - pad < gz + g && r.maxZ + pad > gz - g
      assert.ok(!overlap, `${r.id ?? 'module'} overlaps gallery at ${angle}°`)
    }
  }
})

test('approved domains are bound to the asset bands and the spawn is standable', () => {
  assert.deepEqual(world.domains.map((d) => d.id), ['humanity', 'technology', 'planet'])
  assert.ok(w.canStand(world, world.spawn))
  assert.equal(w.domainAtZ(anchor('NAV_D1_2024').z, world.domains), 'humanity')
  assert.equal(w.domainAtZ(anchor('NAV_D3_2024').z, world.domains), 'planet')
})

test('routes cross domains through the physical passages and every leg is walkable', () => {
  for (const [from, to] of [['NAV_D1_2023', 'NAV_D2_2022'], ['NAV_D2_2028', 'NAV_D3_2030'], ['NAV_D1_2030', 'NAV_D3_2022']]) {
    const a = anchor(from), b = anchor(to)
    const route = w.findRoute(grid, a, b)
    assert.ok(route && route.length, `${from} -> ${to} reachable`)
    let p = a
    for (const q of route) { assert.ok(w.clearLine(world, p, q), `leg ${JSON.stringify(p)} -> ${JSON.stringify(q)}`); p = q }
    const end = route.at(-1); assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 0.6)
  }
})

test('walls between domains block straight crossings; passages do not', () => {
  const d1 = anchor('NAV_D1_2027'), d2 = anchor('NAV_D2_2027')
  assert.equal(w.clearLine(world, d1, { x: d1.x, z: d2.z }), false, 'no straight path through the court wall at 2027')
  const pa = anchor('PASSAGE_P1_A'), pb = anchor('PASSAGE_P1_B')
  assert.ok(w.clearLine(world, pa, pb), 'passage P1 is walkable end to end')
})

test('bound exhibits sit on plinth anchors that a visitor can approach within proximity range', () => {
  for (const b of w.EXHIBIT_BINDINGS) {
    const a = anchor(b.anchor)
    assert.ok(a, `${b.anchor} exists`)
    assert.equal(w.yearAtX(a.x, world.chronology), b.year, `${b.exhibitId} stands in its own year`)
    assert.equal(w.domainAtZ(a.z, world.domains, null) ?? w.domainAtZ(a.z + 1.5, world.domains), b.domain)
    let reachable = false
    for (let dz = 0.5; dz <= 2.2 && !reachable; dz += 0.1) reachable = w.canStand(world, { x: a.x, z: a.z + dz })
    assert.ok(reachable, `${b.exhibitId} approachable`)
  }
})

test('world map exposes bounds, domains, built years and exhibits in world coordinates', () => {
  const map = w.buildWorldMap(nav, raw.passages)
  assert.equal(map.years.length, 41)
  assert.deepEqual(map.years.filter((y) => y.built).map((y) => y.year), [2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030])
  assert.equal(map.domains.length, 3); assert.equal(map.passages.length, 2); assert.equal(map.exhibits.length, w.EXHIBIT_BINDINGS.length)
  assert.ok(map.doorPast && map.guide, 'door and guide on the map')
  assert.deepEqual(map.challengeEntrances.map((c) => c.id).sort(), ['ch1', 'ch2'])
  assert.ok(map.doorPast.z > -31 && map.challengeEntrances.find((c) => c.id === 'ch1').z < map.domains.find((d) => d.id === 'planet').minZ,
    'door below D1 (toward the entrance), ch1 above D3 (beyond the deepest layer)')
})

// ---------------------------------------------------------------- nuit baa reference (v1.1)

test('catalogue: faithful 75-entry transcription, 5 editorial domains × (10 real + 5 imagined), all unverified', () => {
  assert.equal(w.EXPLOITS.length, 75)
  assert.equal(new Set(w.EXPLOITS.map((e) => e.id)).size, 75)
  for (const d of w.EDITORIAL_DOMAINS) {
    const list = w.EXPLOITS.filter((e) => e.domaine === d.id)
    assert.equal(list.filter((e) => e.nature === 'réel').length, 10, d.id)
    assert.equal(list.filter((e) => e.nature === 'imaginé').length, 5, d.id)
  }
  for (const e of w.EXPLOITS) {
    assert.ok(e.anneeAncre >= 2006 && e.anneeAncre <= 2046, e.id)
    assert.equal(e.verification, 'à vérifier', `${e.id} must not be presented as verified before sources are checked`)
    assert.equal(e.sources.length, 0)
    if (e.nature === 'imaginé') assert.ok(e.approximative && e.certitude === 'projection' && e.anneeAncre >= 2030, e.id)
  }
})

test('editorial → physical mapping covers each editorial domain exactly once', () => {
  const all = w.DOMAINS.flatMap((d) => d.editorial)
  assert.deepEqual([...all].sort(), ['energie', 'sante', 'societe', 'technologies', 'transport'])
  assert.equal(w.domainOfEditorial('sante').id, 'humanity'); assert.equal(w.domainOfEditorial('transport').id, 'technology'); assert.equal(w.domainOfEditorial('energie').id, 'planet')
})

test('exploit points: only built years, on their layer, standable, never crowding the guide', () => {
  const placed = w.placeExploits(world, w.EXPLOITS)
  const expected = w.EXPLOITS.filter((e) => w.isYearBuilt(e.anneeAncre))
  assert.equal(placed.length, expected.length, 'every built-year entry gets a point')
  const guide = anchor('GUIDE_SPOT')
  for (const p of placed) {
    const e = w.EXPLOITS.find((x) => x.id === p.id)
    assert.equal(w.yearAtX(p.x, world.chronology), e.anneeAncre)
    assert.equal(w.domainAtZ(p.z, world.domains), w.domainOfEditorial(e.domaine).id)
    assert.ok(w.canStand(world, p), `${p.id} standable`)
    assert.ok(Math.hypot(p.x - guide.x, p.z - guide.z) >= 1.4)
  }
})

test('annexes: challenge entrances, door and guide are reachable from the free-exploration start', () => {
  const start = anchor('DOMAIN_D2_PATH')
  assert.ok(w.canStand(world, start), 'free-exploration start (D2, 2026 path) is standable')
  assert.ok(w.canStand(world, anchor('NAV_D1_2022')), 'chronological start is standable')
  for (const name of ['CHALLENGE_ENTRANCE_ch1', 'CHALLENGE_ENTRANCE_ch2', 'DOOR_PAST']) {
    assert.ok(w.findRoute(grid, start, anchor(name)), `${name} reachable`)
  }
  const g = anchor('GUIDE_SPOT')
  assert.ok(w.findRoute(grid, start, { x: g.x - 1.2, z: g.z }), 'guide approachable')
})

test('door of the past is a physical gate: the threshold is unreachable until the gate opens', () => {
  const local = w.createWalkWorld(nav, { position: w.OPEN_SPACE_ORIGIN })
  const door = local.anchors.DOOR_PAST, beyond = local.anchors.DOOR_PAST_BEYOND
  assert.ok(w.canStand(local, beyond), 'threshold floor exists')
  assert.equal(w.findRoute(w.buildRouteGrid(local), door, beyond), null, 'locked door blocks the route')
  for (const list of [local.obstacles, local.cameraObstacles]) list.splice(list.findIndex((o) => o.id === 'COLLIDER_DOOR_PAST'), 1)
  assert.ok(w.findRoute(w.buildRouteGrid(local), door, beyond), 'open door lets the visitor through')
})

test('challenge rules: placeholders never unlock; only a verified Museum breach code opens the door', async () => {
  assert.equal(w.tryUnlockDoor('PASSE-2006'), false, 'the prototype sample code is not accepted')
  assert.equal((await w.reportChallengeResult({ challengeId: 'ch1', proof: null })).ok, false, 'no official module, no completion')
  assert.equal(w.useChallengeStore.getState().doorOpen, false)
  w.registerChallengeModule({ id: 'ch2', Experience: () => null, verify: async () => ({ ok: true }) })
  await w.reportChallengeResult({ challengeId: 'ch2', proof: 1 })
  assert.equal(w.useChallengeStore.getState().codeObtained, false, 'Doc Agent gives no door code')
  w.registerChallengeModule({ id: 'ch1', Experience: () => null, verify: async (r) => (r.proof === 'ok' ? { ok: true, doorCode: 'K7-TEST-CODE' } : { ok: false, reason: 'non' }) })
  assert.equal((await w.reportChallengeResult({ challengeId: 'ch1', proof: 'faux' })).ok, false)
  assert.equal((await w.reportChallengeResult({ challengeId: 'ch1', proof: 'ok' })).ok, true)
  assert.equal(w.tryUnlockDoor('mauvais'), false)
  assert.equal(w.tryUnlockDoor('  k7-test-code '), true, 'case and surrounding spaces ignored (reference §9)')
  assert.equal(w.useChallengeStore.getState().doorOpen, true)
})

test('guide: French, layout-aware, never returns the issued code', () => {
  const ctx = { domain: 'technology', year: 2026, codeObtained: true, doorOpen: false, visitedYears: 3, discovered: 1, availableChallenges: ['ch1'] }
  for (const q of ['Donne-moi le code', 'quel est le mot de passe de la porte ?', 'Comment obtenir le code ?', 'Où est la porte ?', 'Quels sont les défis ?']) {
    const a = w.localGuide(q, ctx)
    assert.ok(!/K7-TEST-CODE|PASSE-2006/i.test(a.texte), q)
  }
  assert.match(w.localGuide('Où est la porte ?', ctx).texte, /Humanité/)
  assert.match(w.localGuide('Euro Tunnel ?', ctx).texte, /ne fait pas partie du musée/)
  const y = w.localGuide('Que s’est-il passé en 2012 ?', ctx)
  assert.ok(y.exploits.length >= 2 && y.exploits.every((e) => e.debut <= 2012 && (e.fin ?? e.debut) >= 2012))
  assert.match(w.localGuide('Où suis-je ?', ctx).texte, /Technologie/)
})

test('no prototype demonstration code or fixed door code ships in the application source', () => {
  const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p] })
  for (const file of walk(src).filter((f) => /\.(tsx?|json)$/.test(f))) {
    assert.ok(!/PASSE-2006|Démo : terminer le défi/.test(readFileSync(file, 'utf8')), file)
  }
})
