import type { Terrain } from '../../../game/terrain'
import { isPointInWater } from '../../../game/terrain'
import type { WorldBase } from '../baseSlice'
import type { Squad } from '../squadsSlice'
import type { Unit } from '../unitsSlice'
import { tickSquadEngagement } from './squadEngagement'

const UNIT_SPEED = 140
const UNIT_TARGET_RADIUS = 600
const UNIT_TARGET_EPSILON = 16
const SQUAD_SPEED = 120
const SQUAD_TARGET_EPSILON = 24
const SQUAD_FORMATION_SPACING = 18
const UNIT_FORMATION_EPSILON = 28
const WATER_SPEED_MULTIPLIER = 0.45

export const tickMovement = ({
  dtSeconds,
  terrain,
  squads,
  units,
  playerBase,
  enemyBases,
}: {
  dtSeconds: number
  terrain: Terrain
  squads: Squad[]
  units: Unit[]
  playerBase: WorldBase
  enemyBases: WorldBase[]
}) => {
  const speedMultiplierAt = (x: number, y: number) =>
    isPointInWater(terrain, x, y) ? WATER_SPEED_MULTIPLIER : 1

  const pickNewSquadTargetFrom = (squad: Squad, x: number, y: number) => {
    squad.targetX = x + (Math.random() * 2 - 1) * UNIT_TARGET_RADIUS
    squad.targetY = y + (Math.random() * 2 - 1) * UNIT_TARGET_RADIUS
  }

  const pickNewTarget = (unit: Unit) => {
    unit.targetX = unit.x + (Math.random() * 2 - 1) * UNIT_TARGET_RADIUS
    unit.targetY = unit.y + (Math.random() * 2 - 1) * UNIT_TARGET_RADIUS
  }

  const squadById = new Map<number, Squad>()
  for (const squad of squads) squadById.set(squad.id, squad)

  const unitById = new Map<number, Unit>()
  for (const unit of units) unitById.set(unit.id, unit)

  const memberIdsBySquadId = new Map<number, number[]>()
  for (const unit of units) {
    if (unit.squadId === null) continue
    const list = memberIdsBySquadId.get(unit.squadId) ?? []
    list.push(unit.id)
    memberIdsBySquadId.set(unit.squadId, list)
  }
  for (const list of memberIdsBySquadId.values()) list.sort((a, b) => a - b)

  const leaderUnitIdBySquadId = new Map<number, number>()
  for (const squad of squads) {
    const members = memberIdsBySquadId.get(squad.id) ?? []
    if (members.length <= 0) continue

    const currentLeaderId = squad.leaderUnitId
    const hasLeader =
      currentLeaderId !== null && members.includes(currentLeaderId)
    const nextLeaderId = (() => {
      if (hasLeader) return currentLeaderId
      const picked = members[Math.floor(Math.random() * members.length)]
      return picked ?? members[0]
    })()
    if (nextLeaderId === undefined) continue
    squad.leaderUnitId = nextLeaderId
    leaderUnitIdBySquadId.set(squad.id, nextLeaderId)

    const leader = unitById.get(nextLeaderId) ?? null
    if (!leader) continue

    squad.x = leader.x
    squad.y = leader.y

    const engagePos = tickSquadEngagement({
      squad,
      squadX: squad.x,
      squadY: squad.y,
      units,
      unitById,
      enemyBases,
    })

    const hasDestination =
      squad.destinationX !== null && squad.destinationY !== null
    const destinationX = squad.destinationX
    const destinationY = squad.destinationY
    const targetX =
      engagePos?.x ??
      (hasDestination && destinationX !== null ? destinationX : squad.targetX)
    const targetY =
      engagePos?.y ??
      (hasDestination && destinationY !== null ? destinationY : squad.targetY)

    const dx = targetX - leader.x
    const dy = targetY - leader.y
    const distSq = dx * dx + dy * dy
    if (distSq < SQUAD_TARGET_EPSILON * SQUAD_TARGET_EPSILON) {
      if (!hasDestination && engagePos === null) {
        pickNewSquadTargetFrom(squad, leader.x, leader.y)
      }
      continue
    }

    const dist = Math.sqrt(distSq)
    const maxStep =
      SQUAD_SPEED * speedMultiplierAt(leader.x, leader.y) * dtSeconds
    const step = Math.min(maxStep, dist)

    leader.x += (dx / dist) * step
    leader.y += (dy / dist) * step

    squad.x = leader.x
    squad.y = leader.y
  }

  const hash01 = (seed: number) => {
    let x = seed | 0
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return (x >>> 0) / 0xffffffff
  }

  const formationOffset = (unitId: number, index: number, size: number) => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    const maxRadius = Math.sqrt(size) * SQUAD_FORMATION_SPACING * 0.85
    const t = index + 0.5
    const radius = Math.sqrt(t / size) * maxRadius
    const angle = t * goldenAngle

    const jitterX = (hash01(unitId * 1103515245 + 12345) - 0.5) * 6
    const jitterY = (hash01(unitId * 214013 + 2531011) - 0.5) * 6

    return {
      x: Math.cos(angle) * radius + jitterX,
      y: Math.sin(angle) * radius + jitterY,
    }
  }

  const memberInfoByUnitId = new Map<
    number,
    { squadId: number; index: number; size: number }
  >()

  for (const [squadId, members] of memberIdsBySquadId) {
    const leaderId = leaderUnitIdBySquadId.get(squadId) ?? null
    const formationMembers =
      leaderId === null ? members : members.filter((id) => id !== leaderId)

    for (const [index, unitId] of formationMembers.entries()) {
      memberInfoByUnitId.set(unitId, {
        squadId,
        index,
        size: formationMembers.length,
      })
    }
  }

  for (const unit of units) {
    if (unit.team === 'enemy' && unit.squadId === null) {
      unit.targetX = playerBase.x
      unit.targetY = playerBase.y
    }

    if (unit.squadId !== null) {
      const leaderId = leaderUnitIdBySquadId.get(unit.squadId) ?? null
      if (leaderId !== null && unit.id === leaderId) continue

      const info = memberInfoByUnitId.get(unit.id) ?? null
      const squad = squadById.get(unit.squadId) ?? null
      const leader = leaderId !== null ? (unitById.get(leaderId) ?? null) : null
      const offset =
        info && squad ? formationOffset(unit.id, info.index, info.size) : null

      const centerX = leader?.x ?? squad?.x ?? unit.x
      const centerY = leader?.y ?? squad?.y ?? unit.y

      const targetX = centerX + (offset?.x ?? 0)
      const targetY = centerY + (offset?.y ?? 0)

      const dx = targetX - unit.x
      const dy = targetY - unit.y
      const distSq = dx * dx + dy * dy

      if (distSq < UNIT_FORMATION_EPSILON * UNIT_FORMATION_EPSILON) continue

      const dist = Math.sqrt(distSq)
      const maxStep = UNIT_SPEED * speedMultiplierAt(unit.x, unit.y) * dtSeconds
      const step = Math.min(maxStep, dist)

      unit.x += (dx / dist) * step
      unit.y += (dy / dist) * step
      continue
    }

    const dx = unit.targetX - unit.x
    const dy = unit.targetY - unit.y
    const distSq = dx * dx + dy * dy

    if (distSq < UNIT_TARGET_EPSILON * UNIT_TARGET_EPSILON) {
      if (unit.team !== 'enemy') pickNewTarget(unit)
      continue
    }

    const dist = Math.sqrt(distSq)
    const maxStep = UNIT_SPEED * speedMultiplierAt(unit.x, unit.y) * dtSeconds
    const step = Math.min(maxStep, dist)

    unit.x += (dx / dist) * step
    unit.y += (dy / dist) * step
  }
}
