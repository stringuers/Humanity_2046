// World contract + resident open-space segment checks (node --test scripts/check-world-contract.mjs)
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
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
`
const result = await esbuild.build({
  stdin: { contents: entry, resolveDir: src, loader: 'ts' }, bundle: true, platform: 'node', format: 'esm', write: false,
  define: { 'import.meta.env.BASE_URL': '"/"' },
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

test('placement: open space clears the Hall and every radial gallery footprint', () => {
  const zMaxModule = 2.885 + w.OPEN_SPACE_ORIGIN[2] // membrane canopy front edge (manifest bounds)
  assert.ok(zMaxModule < -17.185, 'clear of the Central Hall (min z -17.185)')
  for (const angle of [0, 55, 145, 205, 325]) {
    const r = (angle * Math.PI) / 180, gz = -25.2 * Math.sin(r)
    assert.ok(gz - 6.7 > zMaxModule || gz + 6.7 < -200, `gallery at ${angle}° (z ${gz.toFixed(1)}) clear of open space`)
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
  assert.ok(map.bounds.maxZ < -27.4 && map.bounds.minZ < -75, 'map footprint stays beyond the radial galleries (z > -27.34)')
})
