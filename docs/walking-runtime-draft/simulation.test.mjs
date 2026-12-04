import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

// Reuse the project's installed bundler; no package manager or emitted build files.
const require = createRequire(new URL('../../app/package.json', import.meta.url))
const esbuild = require('esbuild')
const load = async (file) => {
  const result = await esbuild.build({ entryPoints: [fileURLToPath(new URL(file, import.meta.url))], bundle: true, platform: 'node', format: 'esm', write: false })
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
}
const layout = await load('./worldLayout.ts')
const simulation = await load('./simulation.ts')
const { world, yearAtX, domainAtZ, annualMarkers, canStand, hasFloor, firstObstruction } = layout
const { createPlayer, advancePlayer, relocatePlayer } = simulation
const forwardX = { right: 0, forward: 1, cameraYaw: -Math.PI / 2 }
const tick = (state, input, seconds, hz = 60) => { for (let i = 0; i < Math.round(seconds * hz); i++) advancePlayer(state, input, 1 / hz, world) }
const close = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) <= tolerance, `${a} differs from ${b}`)

test('exactly 41 aligned annual markers, including endpoints and clamped limits', () => {
  assert.equal(annualMarkers.length, 41)
  for (const { year, x } of annualMarkers) assert.equal(yearAtX(x), year)
  assert.equal(yearAtX(-10), 2006); assert.equal(yearAtX(130), 2046)
  assert.equal(yearAtX(NaN, 2022), 2022)
})
test('year hysteresis prevents boundary flicker and supports large explicit relocations', () => {
  assert.equal(yearAtX(1.64, 2006), 2006)
  assert.equal(yearAtX(1.66, 2006), 2007)
  assert.equal(yearAtX(1.36, 2007), 2007)
  assert.equal(yearAtX(1.34, 2007), 2006)
  assert.equal(yearAtX(120, 2006), 2046); assert.equal(yearAtX(0, 2046), 2006)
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

