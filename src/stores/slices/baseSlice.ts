import type { StoreApi } from 'zustand'
import type { Team } from '../types'
import type { ResourcesSlice } from './resourcesSlice'

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

export type WorldBase = {
  id: number
  team: Team
  x: number
  y: number
  hp: number
  maxHp: number
}

export const REPAIR_COST_PER_HP = 1

export const getBaseRepairCost = (base: WorldBase) =>
  Math.ceil(Math.max(0, base.maxHp - base.hp) * REPAIR_COST_PER_HP)

export interface BaseSlice {
  playerBase: WorldBase
  enemyBases: WorldBase[]
  nextBaseId: number
  enemyBaseRespawnTimerSeconds: number
  enemySpawnAccumulatorSeconds: number
  gameStatus: 'running' | 'defeat'
  resetWar: () => void
  repairPlayerBase: () => boolean
}

export const createInitialState = <T extends BaseSlice & ResourcesSlice>(
  set: SetState<T>,
  get: GetState<T>,
): BaseSlice => ({
  playerBase: {
    id: 1,
    team: 'player',
    x: 0,
    y: 0,
    hp: 2500,
    maxHp: 2500,
  },
  enemyBases: [],
  nextBaseId: 2,
  enemyBaseRespawnTimerSeconds: 0,
  enemySpawnAccumulatorSeconds: 0,
  gameStatus: 'running',
  resetWar: () => {
    set({
      playerBase: {
        id: 1,
        team: 'player',
        x: 0,
        y: 0,
        hp: 2500,
        maxHp: 2500,
      },
      enemyBases: [],
      nextBaseId: 2,
      enemyBaseRespawnTimerSeconds: 0,
      enemySpawnAccumulatorSeconds: 0,
      gameStatus: 'running',
      units: [],
      nextUnitId: 1,
      squads: [],
      nextSquadId: 1,
      activeSquadId: null,
      moveTargetingSquadId: null,
      baseDialogBaseId: null,
      squadDialogSquadId: null,
    } as unknown as Partial<T>)
  },
  repairPlayerBase: () => {
    const { playerBase, money } = get()
    const cost = getBaseRepairCost(playerBase)
    if (cost <= 0 || money < cost) return false

    set({
      money: money - cost,
      playerBase: {
        ...playerBase,
        hp: playerBase.maxHp,
      },
    } as Partial<T>)
    return true
  },
})
