import type { Terrain } from '../../../game/terrain'
import { isPointInWater } from '../../../game/terrain'
import { GROUND_HALF_SIZE } from '../../../game/world'
import type { BaseSlice, WorldBase } from '../baseSlice'
import type { UnitsSlice } from '../unitsSlice'

const ENEMY_BASE_MIN_DISTANCE_FROM_PLAYER = 1600
const ENEMY_BASE_MAX_DISTANCE_FROM_PLAYER = 2600
const ENEMY_BASE_MARGIN = 360
const ENEMY_BASE_MAX_TRIES = 1200

const ENEMY_UNIT_SPAWN_INTERVAL_SECONDS = 2.2
const ENEMY_UNIT_MAX_ALIVE = 80

const randomInRange = (min: number, max: number) =>
  min + Math.random() * (max - min)

const pickEnemyBasePosition = (terrain: Terrain, playerBase: WorldBase) => {
  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value))

  const min = -GROUND_HALF_SIZE + ENEMY_BASE_MARGIN
  const max = GROUND_HALF_SIZE - ENEMY_BASE_MARGIN

  for (let tries = 0; tries < ENEMY_BASE_MAX_TRIES; tries++) {
    const angle = Math.random() * Math.PI * 2
    const radius = randomInRange(
      ENEMY_BASE_MIN_DISTANCE_FROM_PLAYER,
      ENEMY_BASE_MAX_DISTANCE_FROM_PLAYER,
    )
    const x = clamp(playerBase.x + Math.cos(angle) * radius, min, max)
    const y = clamp(playerBase.y + Math.sin(angle) * radius, min, max)
    if (isPointInWater(terrain, x, y)) continue
    return { x, y }
  }

  for (let tries = 0; tries < ENEMY_BASE_MAX_TRIES; tries++) {
    const x = randomInRange(min, max)
    const y = randomInRange(min, max)
    if (isPointInWater(terrain, x, y)) continue
    return { x, y }
  }

  return { x: playerBase.x + 2000, y: playerBase.y }
}

export const tickEnemyBasesAndSpawns = ({
  dtSeconds,
  terrain,
  playerBase,
  enemyBases,
  nextBaseId,
  enemyBaseRespawnTimerSeconds,
  enemySpawnAccumulatorSeconds,
  units,
  nextUnitId,
}: {
  dtSeconds: number
  terrain: Terrain
} & Pick<
  BaseSlice,
  | 'playerBase'
  | 'enemyBases'
  | 'nextBaseId'
  | 'enemyBaseRespawnTimerSeconds'
  | 'enemySpawnAccumulatorSeconds'
> &
  Pick<UnitsSlice, 'units' | 'nextUnitId'>) => {
  let respawn = enemyBaseRespawnTimerSeconds
  if (enemyBases.length === 0) {
    respawn = Math.max(0, respawn - dtSeconds)
    if (respawn <= 0) {
      const pos = pickEnemyBasePosition(terrain, playerBase)
      enemyBases.push({
        id: nextBaseId,
        team: 'enemy',
        x: pos.x,
        y: pos.y,
        hp: 1800,
        maxHp: 1800,
      })
      nextBaseId += 1
      respawn = 0
    }
  }

  let enemyUnitsAlive = units.reduce(
    (sum, u) => sum + (u.team === 'enemy' ? 1 : 0),
    0,
  )
  const canSpawn =
    enemyUnitsAlive < ENEMY_UNIT_MAX_ALIVE && enemyBases.length > 0
  let spawnAcc = enemySpawnAccumulatorSeconds + dtSeconds

  if (canSpawn) {
    while (spawnAcc >= ENEMY_UNIT_SPAWN_INTERVAL_SECONDS) {
      spawnAcc -= ENEMY_UNIT_SPAWN_INTERVAL_SECONDS
      for (const base of enemyBases) {
        if (enemyUnitsAlive >= ENEMY_UNIT_MAX_ALIVE) break

        const angle = Math.random() * Math.PI * 2
        const r = randomInRange(34, 62)
        units.push({
          id: nextUnitId,
          team: 'enemy',
          x: base.x + Math.cos(angle) * r,
          y: base.y + Math.sin(angle) * r,
          targetX: playerBase.x,
          targetY: playerBase.y,
          squadId: null,
          hp: 80,
          maxHp: 80,
          attackDamage: 10,
          attackRange: 40,
          attackCooldownSeconds: 0.75,
          attackCooldownRemainingSeconds: randomInRange(0, 0.75),
        })
        nextUnitId += 1
        enemyUnitsAlive += 1
      }
    }
  }

  return {
    nextBaseId,
    enemyBaseRespawnTimerSeconds: respawn,
    enemySpawnAccumulatorSeconds: spawnAcc,
    nextUnitId,
  }
}
