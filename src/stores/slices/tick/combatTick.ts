import type { BaseSlice } from '../baseSlice'
import type { Unit } from '../unitsSlice'

const ENEMY_BASE_RESPAWN_DELAY_SECONDS = 10

const CELL_SIZE = 96
const cellKey = (cx: number, cy: number) => `${cx},${cy}`

export const tickCombat = ({
  dtSeconds,
  units,
  playerBase,
  enemyBases,
  enemyBaseRespawnTimerSeconds,
  gameStatus,
}: {
  dtSeconds: number
  units: Unit[]
} & Pick<
  BaseSlice,
  'playerBase' | 'enemyBases' | 'enemyBaseRespawnTimerSeconds' | 'gameStatus'
>) => {
  if (gameStatus !== 'running') {
    return { enemyBaseRespawnTimerSeconds, gameStatus }
  }

  const unitById = new Map<number, Unit>()
  const buckets = new Map<string, Unit[]>()

  for (const unit of units) {
    unit.attackCooldownRemainingSeconds = Math.max(
      0,
      unit.attackCooldownRemainingSeconds - dtSeconds,
    )
    if (unit.hp <= 0) continue

    unitById.set(unit.id, unit)
    const cx = Math.floor(unit.x / CELL_SIZE)
    const cy = Math.floor(unit.y / CELL_SIZE)
    const key = cellKey(cx, cy)
    const list = buckets.get(key) ?? []
    list.push(unit)
    buckets.set(key, list)
  }

  const unitDamageById = new Map<number, number>()
  const baseDamageById = new Map<number, number>()

  const neighborOffsets = [-1, 0, 1]

  const pickEnemyUnitTarget = (attacker: Unit) => {
    const rangeSq = attacker.attackRange * attacker.attackRange
    const cx = Math.floor(attacker.x / CELL_SIZE)
    const cy = Math.floor(attacker.y / CELL_SIZE)
    let best: { id: number; distSq: number } | null = null

    for (const ox of neighborOffsets) {
      for (const oy of neighborOffsets) {
        const list = buckets.get(cellKey(cx + ox, cy + oy))
        if (!list) continue
        for (const candidate of list) {
          if (candidate.team === attacker.team) continue
          if (candidate.hp <= 0) continue
          const dx = candidate.x - attacker.x
          const dy = candidate.y - attacker.y
          const distSq = dx * dx + dy * dy
          if (distSq > rangeSq) continue
          if (!best || distSq < best.distSq) best = { id: candidate.id, distSq }
        }
      }
    }

    return best?.id ?? null
  }

  const pickBaseTarget = (attacker: Unit) => {
    const rangeSq = attacker.attackRange * attacker.attackRange

    if (attacker.team === 'enemy') {
      const dx = playerBase.x - attacker.x
      const dy = playerBase.y - attacker.y
      if (dx * dx + dy * dy <= rangeSq) return playerBase.id
      return null
    }

    let best: { id: number; distSq: number } | null = null
    for (const base of enemyBases) {
      const dx = base.x - attacker.x
      const dy = base.y - attacker.y
      const distSq = dx * dx + dy * dy
      if (distSq > rangeSq) continue
      if (!best || distSq < best.distSq) best = { id: base.id, distSq }
    }
    return best?.id ?? null
  }

  for (const unit of units) {
    if (unit.hp <= 0) continue
    if (unit.attackCooldownRemainingSeconds > 0) continue

    const targetUnitId = pickEnemyUnitTarget(unit)
    if (targetUnitId !== null) {
      unitDamageById.set(
        targetUnitId,
        (unitDamageById.get(targetUnitId) ?? 0) + unit.attackDamage,
      )
      unit.attackCooldownRemainingSeconds = unit.attackCooldownSeconds
      continue
    }

    const baseId = pickBaseTarget(unit)
    if (baseId !== null) {
      baseDamageById.set(
        baseId,
        (baseDamageById.get(baseId) ?? 0) + unit.attackDamage,
      )
      unit.attackCooldownRemainingSeconds = unit.attackCooldownSeconds
    }
  }

  for (const [id, dmg] of unitDamageById) {
    const target = unitById.get(id)
    if (!target) continue
    target.hp -= dmg
  }

  for (const [id, dmg] of baseDamageById) {
    if (id === playerBase.id) {
      playerBase.hp -= dmg
      continue
    }
    const base = enemyBases.find((b) => b.id === id) ?? null
    if (!base) continue
    base.hp -= dmg
  }

  playerBase.hp = Math.max(0, playerBase.hp)
  for (const base of enemyBases) base.hp = Math.max(0, base.hp)

  const enemyBasesBefore = enemyBases.length
  for (let i = enemyBases.length - 1; i >= 0; i--) {
    const base = enemyBases[i]
    if (!base) continue
    if (base.hp > 0) continue
    enemyBases.splice(i, 1)
  }

  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i]
    if (!u) continue
    if (u.hp > 0) continue
    units.splice(i, 1)
  }

  let nextGameStatus: BaseSlice['gameStatus'] = gameStatus
  if (playerBase.hp <= 0) nextGameStatus = 'defeat'

  let nextRespawn = enemyBaseRespawnTimerSeconds
  if (enemyBasesBefore > 0 && enemyBases.length === 0) {
    nextRespawn = Math.max(nextRespawn, ENEMY_BASE_RESPAWN_DELAY_SECONDS)
  }

  return {
    enemyBaseRespawnTimerSeconds: nextRespawn,
    gameStatus: nextGameStatus,
  }
}
