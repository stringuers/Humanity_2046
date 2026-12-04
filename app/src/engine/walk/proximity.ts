import type { Point3 } from './worldLayout'

export interface ProximityTarget { id: string; position: Point3; enabled?: boolean }
export interface ProximityOptions { enterRadius?: number; exitRadius?: number; switchMargin?: number }
export interface ProximityTracker {
  readonly nearbyId: string | null
  update: (position: Point3, targets: readonly ProximityTarget[]) => string | null
  /** Explicit intent only. This does not award discovery or open UI by itself. */
  select: (id?: string) => string | null
  clear: () => void
}

export function createProximityTracker(options: ProximityOptions = {}): ProximityTracker {
  const enter = options.enterRadius ?? 2.2, exit = options.exitRadius ?? 2.7, margin = options.switchMargin ?? 0.35
  if (![enter, exit, margin].every(Number.isFinite) || enter <= 0 || exit < enter || margin < 0) throw new RangeError('Invalid proximity hysteresis radii')
  let nearby: string | null = null
  return {
    get nearbyId() { return nearby },
    update(position, targets) {
      if (![position.x, position.y, position.z].every(Number.isFinite)) { nearby = null; return null }
      let currentDistance = Infinity, nearestDistance = Infinity, nearest: string | null = null
      for (const target of targets) {
        if (!target.id || target.enabled === false || ![target.position.x, target.position.y, target.position.z].every(Number.isFinite)) continue
        const distance = Math.hypot(position.x - target.position.x, position.y - target.position.y, position.z - target.position.z)
        if (target.id === nearby) currentDistance = distance
        if (distance <= enter && (distance < nearestDistance || (distance === nearestDistance && target.id < (nearest ?? '')))) {
          nearest = target.id; nearestDistance = distance
        }
      }
      if (currentDistance > exit) nearby = nearest
      else if (nearest && nearest !== nearby && nearestDistance + margin < currentDistance) nearby = nearest
      return nearby
    },
    select(id) { return nearby !== null && (id === undefined || id === nearby) ? nearby : null },
    clear() { nearby = null },
  }
}
