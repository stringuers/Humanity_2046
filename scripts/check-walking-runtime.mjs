import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(new URL('../app/package.json', import.meta.url))
const esbuild = require('esbuild')
const result = await esbuild.build({ entryPoints: [fileURLToPath(new URL('../app/src/engine/walk/index.ts', import.meta.url))], bundle: true, platform: 'node', format: 'esm', write: false })
const runtime = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
const { yearAtX, yearToX, annualMarkersFor, domainAtZ, canStand, hasFloor, firstObstruction, createPlayer, advancePlayer, relocatePlayer, parseNavigationMetadata, createWalkWorld, createInputActions, createProximityTracker } = runtime
const clone = (value) => structuredClone(value)
function fixtureMetadata() {
  const domains = [
    { id: 'health', proposedName: 'Health', proposedThemes: ['health'], z: [-16, -8] },
    { id: 'ai', proposedName: 'AI', proposedThemes: ['ai'], z: [-4, 4] },
    { id: 'space', proposedName: 'Space', proposedThemes: ['space'], z: [8, 16] },
  ]
  return {
    id: 'regression-fixture', version: '1', units: 'meters', frame: 'module-local runtime Y-up',
    chronology: { axis: '+x', yearNow: 2006, metersPerYear: 3, segmentYears: [2006, 2046] },
    domains,
    walkable: Object.fromEntries([
      ...domains.map((d) => [d.id, { x: [0, 120], z: d.z }]),
      ...[0, 30, 60, 90, 120].map((x) => [`path-${x}`, { x: [Math.max(0, x - 1.6), Math.min(120, x + 1.6)], z: [-12, 12] }]),
    ]),
    colliders: domains.flatMap((d) => [15, 45, 75, 105].flatMap((x) => [-2.8, 2.8].map((offset) => ({ name: `column-${d.id}-${x}-${offset}`, center: [x, 2.25, (d.z[0] + d.z[1]) / 2 + offset], size: [0.9, 4.5, 0.9] })))),
    anchors: { SPAWN_AVATAR: [1, 0, 0] },
  }
}
const metadata = fixtureMetadata()
const world = createWalkWorld(parseNavigationMetadata(metadata))
const annualMarkers = annualMarkersFor(world.chronology)
const forwardX = { right: 0, forward: 1, cameraYaw: -Math.PI / 2 }
const tick = (state, input, seconds, hz = 60, targetWorld = world) => { for (let i = 0; i < Math.round(seconds * hz); i++) advancePlayer(state, input, 1 / hz, targetWorld) }
const close = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`)

test('exactly 41 aligned annual markers, including endpoints and clamped limits', () => {
  assert.equal(annualMarkers.length, 41)
  for (const { year, x } of annualMarkers) assert.equal(yearAtX(x, world.chronology), year)
  assert.equal(yearAtX(-10, world.chronology), 2006); assert.equal(yearAtX(130, world.chronology), 2046)
  assert.equal(yearAtX(NaN, world.chronology, 2022), 2022)
})
test('year hysteresis prevents boundary flicker and supports large explicit relocations', () => {
  assert.equal(yearAtX(1.64, world.chronology, 2006), 2006)
  assert.equal(yearAtX(1.66, world.chronology, 2006), 2007)
  assert.equal(yearAtX(1.36, world.chronology, 2007), 2007)
  assert.equal(yearAtX(1.34, world.chronology, 2007), 2006)
  assert.equal(yearAtX(120, world.chronology, 2006), 2046); assert.equal(yearAtX(0, world.chronology, 2046), 2006)
})
test('camera rotation without movement cannot change position, year or domain', () => {
  const state = createPlayer(world, { x: 60, z: 0 })
  for (let i = 0; i < 600; i++) advancePlayer(state, { right: 0, forward: 0, cameraYaw: i * 0.1 }, 1 / 60, world)
  close(state.x, 60); close(state.z, 0); assert.equal(state.year, 2026); assert.equal(state.domain, 'ai')
})
test('actual lateral walking crosses connected domains while preserving the year', () => {
  const state = createPlayer(world, { x: 60, z: -12 })
  const seen = new Set([state.domain])
  for (let i = 0; i < 600; i++) {
    advancePlayer(state, { right: 0, forward: -1, cameraYaw: 0 }, 1 / 60, world)
    seen.add(state.domain)
    assert.equal(state.year, 2026); assert.ok(state.grounded); close(state.x, 60)
  }
  assert.deepEqual([...seen], ['health', null, 'ai', 'space'])
  assert.ok(state.z > 12); assert.ok(state.z <= 15.7 + 1e-8)
})
test('domain hysteresis distinguishes a passage from an adjacent domain', () => {
  assert.equal(domainAtZ(4.1, world.domains, 'ai'), 'ai')
  assert.equal(domainAtZ(4.3, world.domains, 'ai'), null)
  assert.equal(domainAtZ(7.9, world.domains, null), null)
  assert.equal(domainAtZ(8.3, world.domains, null), 'space')
})
test('union floor erosion rejects concave corner overhang without closing passages', () => {
  assert.equal(hasFloor(world, { x: 28.6, z: 4.2 }), false)
  assert.equal(hasFloor(world, { x: 28.71, z: 4.2 }), true)
  for (let z = -12; z <= 12; z += 0.2) assert.ok(canStand(world, { x: 30, z }))
  assert.equal(canStand(world, { x: 10, z: 6 }), false)
})
test('wall boundary blocks leaving a lane outside a connecting passage', () => {
  const state = createPlayer(world, { x: 10, z: 0 })
  tick(state, { right: 0, forward: -1, cameraYaw: 0 }, 5)
  assert.ok(state.z <= 3.7 + 1e-8); assert.ok(state.z > 3.69)
  assert.ok(state.grounded); assert.equal(state.locomotion, 'idle')
})
test('column collision prevents tunnelling at walk and run speeds', () => {
  for (const running of [false, true]) {
    const state = createPlayer(world, { x: 10, z: 2.8 })
    tick(state, { ...forwardX, running }, 5, 30)
    assert.ok(state.x <= 14.25 + 1e-7); assert.ok(state.x > 14.24)
    assert.ok(canStand(world, state)); assert.ok(state.grounded)
  }
})
test('blocked diagonal motion slides along a wall rather than sticking', () => {
  const state = createPlayer(world, { x: 4, z: 3.6 })
  tick(state, { right: 1, forward: -1, cameraYaw: 0 }, 2)
  assert.ok(state.x > 7); assert.ok(state.z <= 3.7 + 1e-8); assert.ok(state.speed > 1)
})
test('diagonal input has the same maximum speed as axial input', () => {
  const straight = createPlayer(world, { x: 60, z: 0 })
  const diagonal = createPlayer(world, { x: 60, z: 0 })
  tick(straight, forwardX, 0.6)
  tick(diagonal, { right: 1, forward: 1, cameraYaw: -Math.PI / 2 }, 0.6)
  close(straight.distanceTravelled, diagonal.distanceTravelled)
  close(straight.speed, 2.8); close(diagonal.speed, 2.8)
})
test('30, 60 and 144 Hz rendering produces the same fixed-step trajectory', () => {
  const states = [30, 60, 144].map((hz) => {
    const state = createPlayer(world, { x: 1, z: 0 })
    tick(state, forwardX, 8, hz); tick(state, { ...forwardX, forward: 0 }, 1, hz)
    return state
  })
  for (const state of states) {
    close(state.x, states[0].x); close(state.distanceTravelled, states[0].distanceTravelled)
    close(state.speed, 0); assert.equal(state.locomotion, 'idle')
    assert.ok(state.x > 22 && state.x < 24); assert.equal(state.y, 0)
  }
})
test('pausing clears momentum and accumulated input time', () => {
  const state = createPlayer(world)
  tick(state, forwardX, 1)
  const x = state.x
  advancePlayer(state, { ...forwardX, paused: true }, 1, world)
  close(state.x, x); close(state.velocityX, 0); close(state.accumulator, 0)
  advancePlayer(state, { ...forwardX, forward: 0 }, 1 / 60, world)
  close(state.x, x)
})
test('large resume delta is capped; malformed input/time cannot corrupt state', () => {
  const state = createPlayer(world)
  advancePlayer(state, forwardX, 100, world)
  assert.ok(state.x < 1.1)
  advancePlayer(state, { right: NaN, forward: Infinity, cameraYaw: NaN }, NaN, world)
  assert.ok(Number.isFinite(state.x)); assert.ok(Number.isFinite(state.facingYaw))
  tick(state, { right: NaN, forward: Infinity, cameraYaw: NaN }, 1)
  assert.ok(Number.isFinite(state.x)); assert.ok(state.grounded)
})
test('accessible relocation validates floor/collision and synchronizes real player mapping', () => {
  const state = createPlayer(world)
  assert.equal(relocatePlayer(state, { x: 20, z: 6 }, world), false)
  assert.equal(relocatePlayer(state, { x: 15, z: 2.8 }, world), false)
  assert.equal(relocatePlayer(state, { x: 90, z: 12 }, world), true)
  assert.equal(state.year, 2036); assert.equal(state.domain, 'space'); assert.equal(state.y, 0)
})
test('camera segment collision reports wall and column obstruction with vertical clearance', () => {
  const box = { kind: 'box', id: 'wall', minX: 4, maxX: 4.2, minZ: -2, maxZ: 2, bottom: 0, top: 3 }
  close(firstObstruction({ x: 0, y: 1.6, z: 0 }, { x: 10, y: 1.6, z: 0 }, [box], 0), 0.4)
  close(firstObstruction({ x: 0, y: 1.6, z: 0 }, { x: 10, y: 1.6, z: 0 }, [box], 0.2), 0.38)
  assert.equal(firstObstruction({ x: 0, y: 4, z: 0 }, { x: 10, y: 4, z: 0 }, [box], 0.2), null)
  const column = { kind: 'circle', id: 'column', x: 5, z: 0, radius: 0.5, bottom: 0, top: 3 }
  close(firstObstruction({ x: 0, y: 1, z: 0 }, { x: 10, y: 1, z: 0 }, [column], 0.2), 0.43)
  assert.equal(firstObstruction({ x: 0, y: 1, z: 1 }, { x: 10, y: 1, z: 1 }, [column], 0), null)
  close(firstObstruction({ x: 5, y: 5, z: 0 }, { x: 5, y: 1, z: 0 }, [column], 0), 0.5)
})


test('Claude 3.6m chronology, negative domains and explicit placement are authoritative', () => {
  const nav = fixtureMetadata()
  nav.chronology = { axis: '+x', yearNow: 2026, metersPerYear: 3.6, segmentYears: [2022, 2030] }
  nav.domains = [
    { id: 'D1', proposedName: 'Living Systems', proposedThemes: ['health'], z: [-13.5, -3.5] },
    { id: 'D2', proposedName: 'Knowledge', proposedThemes: ['ai'], z: [-27.5, -17.5] },
    { id: 'D3', proposedName: 'Shared Worlds', proposedThemes: ['culture'], z: [-41.5, -31.5] },
  ]
  nav.walkable = { PATH: { x: [-2.8, 2.8], z: [-46, 0] }, D1: { x: [-15.8, 15.8], z: [-13.5, -3.5] }, D2: { x: [-15.8, 15.8], z: [-27.5, -17.5] }, D3: { x: [-15.8, 15.8], z: [-41.5, -31.5] } }
  nav.colliders = []
  nav.anchors = { SPAWN_AVATAR: [0, 0, -1.7] }
  nav.proposedWorldPlacement = { position: [999, 0, 999] }
  const local = createWalkWorld(parseNavigationMetadata(nav))
  close(local.spawn.z, -1.7)
  const placed = createWalkWorld(parseNavigationMetadata(nav), { position: [10, 0, -17] })
  close(yearToX(2022, placed.chronology), -4.4)
  close(yearToX(2030, placed.chronology), 24.4)
  assert.equal(yearAtX(10, placed.chronology), 2026)
  assert.equal(annualMarkersFor(placed.chronology).length, 41)
  const state = createPlayer(placed)
  tick(state, { right: 0, forward: 1, cameraYaw: 0 }, 12, 60, placed)
  assert.equal(state.year, 2026); close(state.x, 10)
  assert.ok(state.z < -45); assert.equal(state.domain, 'D3')
})
test('metadata validator rejects malformed chronology, floors, colliders, anchors and duplicate ids', () => {
  const mutations = [
    (m) => { m.units = 'centimeters' },
    (m) => { m.frame = 'Blender Z-up' },
    (m) => { m.chronology.axis = '+z' },
    (m) => { m.chronology.metersPerYear = 0 },
    (m) => { m.chronology.segmentYears = [2026, 2006] },
    (m) => { m.chronology.segmentYears = [2005, 2046] },
    (m) => { m.walkable.health.x = [5, 5] },
    (m) => { m.walkable.health.z = [NaN, 3] },
    (m) => { m.colliders[0].size[1] = -1 },
    (m) => { m.colliders.push(clone(m.colliders[0])) },
    (m) => { m.domains[1].id = m.domains[0].id },
    (m) => { m.domains[1].z = [-15, -7] },
    (m) => { delete m.anchors.SPAWN_AVATAR },
    (m) => { m.anchors.SPAWN_AVATAR = [1, 2, 0] },
    (m) => { m.anchors.camera = [0, Infinity, 0] },
  ]
  for (const mutate of mutations) {
    const bad = clone(metadata); mutate(bad)
    assert.throws(() => parseNavigationMetadata(bad), runtime.NavigationValidationError)
  }
  assert.throws(() => parseNavigationMetadata(null), runtime.NavigationValidationError)
  const unsafe = clone(metadata); unsafe.anchors.SPAWN_AVATAR = [15, 0, 2.8]
  assert.throws(() => createWalkWorld(parseNavigationMetadata(unsafe)), /SPAWN_AVATAR/)
  assert.throws(() => createWalkWorld(parseNavigationMetadata(metadata), { position: [0, NaN, 0] }), /placement/)
})
test('validated metadata is copied and proposed placement cannot silently move runtime', () => {
  const source = clone(metadata), nav = parseNavigationMetadata(source)
  source.walkable.health.x[0] = 800
  source.anchors.SPAWN_AVATAR[0] = 500
  assert.equal(nav.walkable.health.x[0], 0); assert.equal(nav.anchors.SPAWN_AVATAR[0], 1)
})
test('nonresident segment is closed and cannot spawn, relocate or advance a player', () => {
  const closed = createWalkWorld(parseNavigationMetadata(metadata), { resident: false })
  assert.equal(closed.surfaces.length, 0); assert.equal(canStand(closed, world.spawn), false)
  assert.throws(() => createPlayer(closed), /spawn/)
  const player = createPlayer(world), x = player.x
  tick(player, forwardX, 1, 60, closed)
  close(player.x, x); assert.equal(player.grounded, false)
  assert.equal(relocatePlayer(player, world.spawn, closed), false)
})
test('walking is bounded by the resident navigation floor even if full chronology is catalogued', () => {
  const nav = clone(metadata)
  nav.chronology.segmentYears = [2006, 2008]
  nav.walkable = { segment: { x: [0, 7.5], z: [-4, 4] } }
  nav.colliders = []
  const segment = createWalkWorld(parseNavigationMetadata(nav))
  const player = createPlayer(segment)
  tick(player, { ...forwardX, running: true }, 10, 30, segment)
  assert.ok(player.x <= 7.2 + 1e-8); assert.ok(player.x > 7.19)
  assert.equal(annualMarkersFor(segment.chronology).length, 41)
})
test('imperative inputs normalize, consume one-shot actions, and clear every stale source on suspend', () => {
  const input = createInputActions()
  input.setKey('KeyW', true); input.setKey('KeyD', true)
  input.addLook(10, -4); input.requestInteraction(); input.requestReset()
  const frame = input.consumeFrame()
  assert.equal(frame.forward, 1); assert.equal(frame.right, 1); assert.equal(frame.lookX, 10)
  assert.equal(frame.interactionRequested, true); assert.equal(frame.resetRequested, true)
  const next = input.consumeFrame(); assert.equal(next.lookX, 0); assert.equal(next.interactionRequested, false)
  input.suspend('menu', true); input.suspend('blur', true)
  input.setMovement(1, 1); input.requestInteraction()
  assert.equal(input.getState().forward, 0); assert.equal(input.getState().interactionRequested, false)
  input.suspend('menu', false); assert.equal(input.getState().suspended, true)
  input.suspend('blur', false); input.setKey('KeyD', false)
  assert.equal(input.getState().forward, 0); assert.equal(input.getState().right, 0)
  input.setMovement(Infinity, NaN); assert.equal(input.getState().right, 0)
  input.setKey('KeyW', true); assert.equal(input.getState().forward, 1)
  input.clear(); assert.equal(input.getState().forward, 0)
})
test('proximity has stable entry/exit and requires explicit matching selection', () => {
  const tracker = createProximityTracker({ enterRadius: 2, exitRadius: 2.5, switchMargin: 0.3 })
  const targets = [{ id: 'a', position: { x: 0, y: 0, z: 0 } }, { id: 'b', position: { x: 3, y: 0, z: 0 } }]
  assert.equal(tracker.select(), null)
  assert.equal(tracker.update({ x: 0, y: 0, z: 0 }, targets), 'a')
  assert.equal(tracker.select('b'), null); assert.equal(tracker.select('a'), 'a')
  assert.equal(tracker.update({ x: 1.6, y: 0, z: 0 }, targets), 'a')
  assert.equal(tracker.update({ x: 1.7, y: 0, z: 0 }, targets), 'b')
  assert.equal(tracker.update({ x: 5.3, y: 0, z: 0 }, targets), 'b')
  assert.equal(tracker.update({ x: 5.6, y: 0, z: 0 }, targets), null)
  tracker.update({ x: 0, y: 0, z: 0 }, targets)
  assert.equal(tracker.update({ x: 0, y: 0, z: 0 }, [{ ...targets[0], enabled: false }]), null)
})
