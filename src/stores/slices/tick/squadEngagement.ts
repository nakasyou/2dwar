import type { WorldBase } from '../baseSlice'
import type { Squad, SquadEngageTarget } from '../squadsSlice'
import type { Unit } from '../unitsSlice'

const SQUAD_ENGAGE_START_RADIUS = 520
const SQUAD_ENGAGE_STOP_RADIUS = 980
const ROUTE_CORRIDOR_RADIUS = 180
const ROUTE_MAX_DEVIATION = 320

const distSq = (ax: number, ay: number, bx: number, by: number) => {
  const dx = ax - bx
  const dy = ay - by
  return dx * dx + dy * dy
}

const pointToSegmentDistSq = (
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) => {
  const abx = bx - ax
  const aby = by - ay
  const apx = px - ax
  const apy = py - ay
  const abLenSq = abx * abx + aby * aby
  if (abLenSq <= 0) return distSq(px, py, ax, ay)

  const t = Math.max(0, Math.min(1, (apx * abx + apy * aby) / abLenSq))
  const cx = ax + abx * t
  const cy = ay + aby * t
  return distSq(px, py, cx, cy)
}

const resolveEngageTargetPos = ({
  target,
  unitById,
  enemyBases,
}: {
  target: SquadEngageTarget
  unitById: Map<number, Unit>
  enemyBases: WorldBase[]
}) => {
  if (!target) return null
  if (target.kind === 'unit') {
    const unit = unitById.get(target.id) ?? null
    return unit ? { x: unit.x, y: unit.y } : null
  }
  const base = enemyBases.find((b) => b.id === target.id) ?? null
  return base ? { x: base.x, y: base.y } : null
}

const findNearestEnemyAround = ({
  fromX,
  fromY,
  radius,
  units,
  enemyBases,
}: {
  fromX: number
  fromY: number
  radius: number
  units: Unit[]
  enemyBases: WorldBase[]
}): SquadEngageTarget => {
  const rSq = radius * radius
  let best: { kind: 'unit' | 'base'; id: number; distSq: number } | null = null

  for (const u of units) {
    if (u.team !== 'enemy') continue
    const d = distSq(fromX, fromY, u.x, u.y)
    if (d > rSq) continue
    if (!best || d < best.distSq) best = { kind: 'unit', id: u.id, distSq: d }
  }

  for (const base of enemyBases) {
    const d = distSq(fromX, fromY, base.x, base.y)
    if (d > rSq) continue
    if (!best || d < best.distSq)
      best = { kind: 'base', id: base.id, distSq: d }
  }

  return best ? { kind: best.kind, id: best.id } : null
}

const findNearestEnemyOnRoute = ({
  routeFromX,
  routeFromY,
  destX,
  destY,
  fromX,
  fromY,
  units,
  enemyBases,
}: {
  routeFromX: number
  routeFromY: number
  destX: number
  destY: number
  fromX: number
  fromY: number
  units: Unit[]
  enemyBases: WorldBase[]
}): SquadEngageTarget => {
  const corridorSq = ROUTE_CORRIDOR_RADIUS * ROUTE_CORRIDOR_RADIUS
  const radiusSq = SQUAD_ENGAGE_START_RADIUS * SQUAD_ENGAGE_START_RADIUS

  let best: { kind: 'unit' | 'base'; id: number; distSq: number } | null = null

  for (const u of units) {
    if (u.team !== 'enemy') continue
    const dFrom = distSq(fromX, fromY, u.x, u.y)
    if (dFrom > radiusSq) continue
    const dRoute = pointToSegmentDistSq(
      u.x,
      u.y,
      routeFromX,
      routeFromY,
      destX,
      destY,
    )
    if (dRoute > corridorSq) continue
    if (!best || dFrom < best.distSq)
      best = { kind: 'unit', id: u.id, distSq: dFrom }
  }

  for (const base of enemyBases) {
    const dFrom = distSq(fromX, fromY, base.x, base.y)
    if (dFrom > radiusSq) continue
    const dRoute = pointToSegmentDistSq(
      base.x,
      base.y,
      routeFromX,
      routeFromY,
      destX,
      destY,
    )
    if (dRoute > corridorSq) continue
    if (!best || dFrom < best.distSq)
      best = { kind: 'base', id: base.id, distSq: dFrom }
  }

  return best ? { kind: best.kind, id: best.id } : null
}

export const tickSquadEngagement = ({
  squad,
  squadX,
  squadY,
  units,
  unitById,
  enemyBases,
}: {
  squad: Squad
  squadX: number
  squadY: number
  units: Unit[]
  unitById: Map<number, Unit>
  enemyBases: WorldBase[]
}) => {
  const hasDestination =
    squad.destinationX !== null && squad.destinationY !== null

  if (
    hasDestination &&
    (squad.routeFromX === null || squad.routeFromY === null)
  ) {
    squad.routeFromX = squadX
    squad.routeFromY = squadY
  }

  if (squad.engageTarget) {
    const pos = resolveEngageTargetPos({
      target: squad.engageTarget,
      unitById,
      enemyBases,
    })
    if (!pos) {
      squad.engageTarget = null
      return null
    }

    const d = distSq(squadX, squadY, pos.x, pos.y)
    if (d > SQUAD_ENGAGE_STOP_RADIUS * SQUAD_ENGAGE_STOP_RADIUS) {
      squad.engageTarget = null
      return null
    }

    if (hasDestination) {
      const routeFromX = squad.routeFromX ?? squadX
      const routeFromY = squad.routeFromY ?? squadY
      const destX = squad.destinationX ?? squadX
      const destY = squad.destinationY ?? squadY
      const deviationSq = pointToSegmentDistSq(
        squadX,
        squadY,
        routeFromX,
        routeFromY,
        destX,
        destY,
      )
      if (deviationSq > ROUTE_MAX_DEVIATION * ROUTE_MAX_DEVIATION) {
        squad.engageTarget = null
        return null
      }
    }

    return pos
  }

  const found = hasDestination
    ? findNearestEnemyOnRoute({
        routeFromX: squad.routeFromX ?? squadX,
        routeFromY: squad.routeFromY ?? squadY,
        destX: squad.destinationX ?? squadX,
        destY: squad.destinationY ?? squadY,
        fromX: squadX,
        fromY: squadY,
        units,
        enemyBases,
      })
    : findNearestEnemyAround({
        fromX: squadX,
        fromY: squadY,
        radius: SQUAD_ENGAGE_START_RADIUS,
        units,
        enemyBases,
      })

  if (!found) return null
  squad.engageTarget = found

  return resolveEngageTargetPos({ target: found, unitById, enemyBases })
}
