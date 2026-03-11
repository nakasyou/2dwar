import type { StoreApi } from 'zustand'
import type { BaseSlice } from './baseSlice'
import type { DemographicsSlice } from './demographicsSlice'
import type { ResourcesSlice } from './resourcesSlice'
import type { SquadsSlice } from './squadsSlice'
import type { TerrainSlice } from './terrainSlice'
import { tickCombat } from './tick/combatTick'
import { tickDemographics } from './tick/demographicsTick'
import { tickEnemyBasesAndSpawns } from './tick/enemyTick'
import { tickMovement } from './tick/movementTick'
import type { UnitsSlice } from './unitsSlice'

export interface TickSlice {
  simYears: number
  tick: (dtSeconds: number) => void
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

export const createInitialState = <
  T extends TickSlice &
    BaseSlice &
    ResourcesSlice &
    DemographicsSlice &
    TerrainSlice &
    SquadsSlice &
    UnitsSlice,
>(
  set: SetState<T>,
  _get: GetState<T>,
): TickSlice => ({
  simYears: 0,
  tick: (dtSeconds) => {
    if (!Number.isFinite(dtSeconds) || dtSeconds <= 0) return

    set((state) => {
      if (state.gameStatus !== 'running') return {} as Partial<T>

      const next = {
        money: state.money + state.populationTotal * dtSeconds,
        birthBuffer: state.birthBuffer,
        populationByAge: { ...state.populationByAge },
        agingBufferByAge: { ...state.agingBufferByAge },
        deathBufferByAge: { ...state.deathBufferByAge },
        populationTotal: state.populationTotal,
        units: state.units.map((u) => ({ ...u })),
        nextUnitId: state.nextUnitId,
        squads: state.squads.map((s) => ({ ...s })),
        playerBase: { ...state.playerBase },
        enemyBases: state.enemyBases.map((b) => ({ ...b })),
        nextBaseId: state.nextBaseId,
        enemyBaseRespawnTimerSeconds: state.enemyBaseRespawnTimerSeconds,
        enemySpawnAccumulatorSeconds: state.enemySpawnAccumulatorSeconds,
      } satisfies Partial<
        DemographicsSlice &
          ResourcesSlice &
          UnitsSlice &
          SquadsSlice &
          BaseSlice
      >

      const { dtYears, populationTotal, birthBuffer } = tickDemographics(
        dtSeconds,
        {
          populationByAge: next.populationByAge,
          populationTotal: next.populationTotal,
          birthBuffer: next.birthBuffer,
          agingBufferByAge: next.agingBufferByAge,
          deathBufferByAge: next.deathBufferByAge,
        },
      )
      next.populationTotal = populationTotal
      next.birthBuffer = birthBuffer

      const enemyTickResult = tickEnemyBasesAndSpawns({
        dtSeconds,
        terrain: state.terrain,
        playerBase: next.playerBase,
        enemyBases: next.enemyBases,
        nextBaseId: next.nextBaseId,
        enemyBaseRespawnTimerSeconds: next.enemyBaseRespawnTimerSeconds,
        enemySpawnAccumulatorSeconds: next.enemySpawnAccumulatorSeconds,
        units: next.units,
        nextUnitId: next.nextUnitId,
      })

      next.nextBaseId = enemyTickResult.nextBaseId
      next.enemyBaseRespawnTimerSeconds =
        enemyTickResult.enemyBaseRespawnTimerSeconds
      next.enemySpawnAccumulatorSeconds =
        enemyTickResult.enemySpawnAccumulatorSeconds
      next.nextUnitId = enemyTickResult.nextUnitId

      tickMovement({
        dtSeconds,
        terrain: state.terrain,
        squads: next.squads,
        units: next.units,
        playerBase: next.playerBase,
        enemyBases: next.enemyBases,
      })

      const combatResult = tickCombat({
        dtSeconds,
        units: next.units,
        playerBase: next.playerBase,
        enemyBases: next.enemyBases,
        enemyBaseRespawnTimerSeconds: next.enemyBaseRespawnTimerSeconds,
        gameStatus: state.gameStatus,
      })
      next.enemyBaseRespawnTimerSeconds =
        combatResult.enemyBaseRespawnTimerSeconds
      const nextGameStatus = combatResult.gameStatus

      return {
        money: next.money,
        simYears: state.simYears + dtYears,
        birthBuffer: next.birthBuffer,
        agingBufferByAge: next.agingBufferByAge,
        deathBufferByAge: next.deathBufferByAge,
        populationByAge: next.populationByAge,
        populationTotal: next.populationTotal,
        units: next.units,
        nextUnitId: next.nextUnitId,
        squads: next.squads,
        playerBase: next.playerBase,
        enemyBases: next.enemyBases,
        nextBaseId: next.nextBaseId,
        enemyBaseRespawnTimerSeconds: next.enemyBaseRespawnTimerSeconds,
        enemySpawnAccumulatorSeconds: next.enemySpawnAccumulatorSeconds,
        gameStatus: nextGameStatus,
      } as Partial<T>
    })
  },
})
