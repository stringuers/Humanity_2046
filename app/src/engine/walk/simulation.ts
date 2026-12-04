import { canStand, domainAtZ, yearAtX, PLAYER_RADIUS, type Point2, type WalkWorld } from './worldLayout'

export interface MoveInput {
  /** -1..1, positive means toward the camera's right. */
  right: number
  /** -1..1, positive means toward the camera's forward direction. */
  forward: number
  /** 0 faces world -Z; -PI/2 faces chronology +X. */
  cameraYaw: number
  running?: boolean
  paused?: boolean
}
export interface PlayerState {
  x: number; y: number; z: number
  previousX: number; previousZ: number
  velocityX: number; velocityZ: number
  /** Model-facing yaw: local +Z is forward. */
  facingYaw: number
  speed: number
  distanceTravelled: number
  grounded: boolean
  collided: boolean
  year: number
  domain: string | null
  locomotion: 'idle' | 'walk' | 'run'
  accumulator: number
}
export interface ControllerConfig {
  radius: number
  height: number
  walkSpeed: number
  runSpeed: number
  acceleration: number
  deceleration: number
  turnRate: number
  fixedDelta: number
  maxFrameDelta: number
}
export const DEFAULT_CONTROLLER: Readonly<ControllerConfig> = {
  radius: PLAYER_RADIUS, height: 1.75, walkSpeed: 2.8, runSpeed: 4.8,
  acceleration: 10, deceleration: 14, turnRate: 12,
  fixedDelta: 1 / 120, maxFrameDelta: 0.1,
}

export function createPlayer(world: WalkWorld, start: Point2 = world.spawn): PlayerState {
  if (!canStand(world, start)) throw new Error('Player spawn must fit a walkable, unobstructed surface')
  return {
    x: start.x, y: world.floorY, z: start.z, previousX: start.x, previousZ: start.z,
    velocityX: 0, velocityZ: 0, facingYaw: Math.PI / 2,
    speed: 0, distanceTravelled: 0, grounded: true, collided: false,
    year: yearAtX(start.x, world.chronology), domain: domainAtZ(start.z, world.domains),
    locomotion: 'idle', accumulator: 0,
  }
}

function axisInput(n: number): number { return Number.isFinite(n) ? Math.min(1, Math.max(-1, n)) : 0 }
function shortestAngle(from: number, to: number): number { return Math.atan2(Math.sin(to - from), Math.cos(to - from)) }

function moveAxis(state: PlayerState, axis: 'x' | 'z', amount: number, world: WalkWorld, config: ControllerConfig): boolean {
  if (!amount) return false
  const original = state[axis]
  state[axis] = original + amount
  if (canStand(world, state, config.radius, config.height)) return false
  // Resolve to the last safe point, then let the other axis slide along the obstacle.
  let low = 0, high = 1
  for (let i = 0; i < 14; i += 1) {
    const middle = (low + high) / 2
    state[axis] = original + amount * middle
    if (canStand(world, state, config.radius, config.height)) low = middle
    else high = middle
  }
  state[axis] = original + amount * low
  if (axis === 'x') state.velocityX = 0
  else state.velocityZ = 0
  return true
}

/** Small spatial steps prevent tunnelling even if configured speeds are increased. */
function moveAndSlide(state: PlayerState, dx: number, dz: number, world: WalkWorld, config: ControllerConfig): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (config.radius * 0.5)))
  let collided = false
  for (let i = 0; i < steps; i += 1) {
    const x = state.x + dx / steps, z = state.z + dz / steps
    if (canStand(world, { x, z }, config.radius, config.height)) {
      state.x = x; state.z = z
    } else {
      collided = moveAxis(state, 'x', dx / steps, world, config) || collided
      collided = moveAxis(state, 'z', dz / steps, world, config) || collided
    }
  }
  return collided
}

function fixedStep(state: PlayerState, input: MoveInput, world: WalkWorld, config: ControllerConfig): void {
  const dt = config.fixedDelta
  state.previousX = state.x; state.previousZ = state.z
  const right = axisInput(input.right), forward = axisInput(input.forward)
  const length = Math.max(1, Math.hypot(right, forward))
  const yaw = Number.isFinite(input.cameraYaw) ? input.cameraYaw : 0
  const maxSpeed = input.running ? config.runSpeed : config.walkSpeed
  const targetX = (right * Math.cos(yaw) - forward * Math.sin(yaw)) / length * maxSpeed
  const targetZ = (-right * Math.sin(yaw) - forward * Math.cos(yaw)) / length * maxSpeed
  const changeX = targetX - state.velocityX, changeZ = targetZ - state.velocityZ
  const changeLength = Math.hypot(changeX, changeZ)
  const maximumChange = (right || forward ? config.acceleration : config.deceleration) * dt
  const fraction = changeLength > maximumChange ? maximumChange / changeLength : 1
  state.velocityX += changeX * fraction; state.velocityZ += changeZ * fraction
  state.collided = moveAndSlide(state, state.velocityX * dt, state.velocityZ * dt, world, config)
  const actualX = state.x - state.previousX, actualZ = state.z - state.previousZ
  const distance = Math.hypot(actualX, actualZ)
  state.speed = distance / dt
  state.distanceTravelled += distance
  if (distance > 0.0015) {
    const wantedYaw = Math.atan2(actualX, actualZ)
    const deltaYaw = shortestAngle(state.facingYaw, wantedYaw)
    // Ease toward the travel direction. The cap stays inside a human turning rate
    // so the body does not snap, and close enough that the forward walk does not strafe.
    const eased = deltaYaw * (1 - Math.exp(-config.turnRate * dt))
    const maxStep = 5.2 * dt
    const step = Math.abs(eased) > maxStep ? Math.sign(deltaYaw) * maxStep : eased
    state.facingYaw = Math.atan2(Math.sin(state.facingYaw + step), Math.cos(state.facingYaw + step))
  }
  state.y = world.floorY // Flat-floor contract; slopes require a different grounding system.
  state.grounded = canStand(world, state, config.radius, config.height)
  state.year = yearAtX(state.x, world.chronology, state.year)
  state.domain = domainAtZ(state.z, world.domains, state.domain)
  state.locomotion = state.speed < 0.05 ? 'idle' : state.speed > config.walkSpeed + 0.3 ? 'run' : 'walk'
}

/**
 * Mutates one simulation object, never React state. Returns completed fixed steps.
 * Use accumulator / fixedDelta for optional render interpolation. Pausing clears
 * momentum and residual time so opening a notice never causes an input catch-up.
 */
export function advancePlayer(state: PlayerState, input: MoveInput, frameDelta: number, world: WalkWorld, config: ControllerConfig = DEFAULT_CONTROLLER): number {
  if (input.paused || !world.resident || !canStand(world, state, config.radius, config.height)) {
    state.velocityX = 0; state.velocityZ = 0; state.speed = 0
    state.previousX = state.x; state.previousZ = state.z
    state.accumulator = 0; state.locomotion = 'idle'; state.collided = false
    state.grounded = world.resident && canStand(world, state, config.radius, config.height)
    return 0
  }
  if (!Number.isFinite(frameDelta) || frameDelta <= 0) return 0
  if (![config.radius, config.height, config.fixedDelta, config.maxFrameDelta].every((n) => Number.isFinite(n) && n > 0)
    || ![config.walkSpeed, config.runSpeed, config.acceleration, config.deceleration, config.turnRate].every((n) => Number.isFinite(n) && n >= 0)
    || config.radius < 0.05 || config.radius > 1 || config.height > 3 || config.fixedDelta < 1 / 1000
    || config.maxFrameDelta > 0.25 || config.runSpeed > 20 || config.walkSpeed > 20) {
    throw new RangeError('Invalid or unbounded controller configuration')
  }
  state.accumulator += Math.min(frameDelta, config.maxFrameDelta)
  let steps = 0
  const maximumSteps = Math.ceil(config.maxFrameDelta / config.fixedDelta) + 1
  while (state.accumulator + 1e-10 >= config.fixedDelta && steps < maximumSteps) {
    fixedStep(state, input, world, config)
    state.accumulator = Math.max(0, state.accumulator - config.fixedDelta)
    steps += 1
  }
  return steps
}

/** Secondary accessible travel only: validate before placing the actual player. */
export function relocatePlayer(state: PlayerState, destination: Point2, world: WalkWorld): boolean {
  if (!canStand(world, destination)) return false
  state.x = destination.x; state.z = destination.z; state.y = world.floorY
  state.previousX = state.x; state.previousZ = state.z
  state.velocityX = 0; state.velocityZ = 0; state.speed = 0; state.accumulator = 0
  state.grounded = true; state.collided = false; state.locomotion = 'idle'
  state.year = yearAtX(state.x, world.chronology); state.domain = domainAtZ(state.z, world.domains)
  return true
}
