import type { StoreApi } from 'zustand'
import type { Team } from '../types'
import type { DemographicsSlice } from './demographicsSlice'

export interface Unit {
  id: number
  team: Team
  x: number
  y: number
  targetX: number
  targetY: number
  squadId: number | null
  hp: number
  maxHp: number
  attackDamage: number
  attackRange: number
  attackCooldownSeconds: number
  attackCooldownRemainingSeconds: number
}

export interface UnitsSlice {
  units: Unit[]
  nextUnitId: number
  conscriptToSquad: (squadId: number, count: number) => number
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

const clampInt = (value: number, min: number) =>
  Math.max(min, Math.floor(value))

const randomInRange = (min: number, max: number) =>
  min + Math.random() * (max - min)

export const createInitialState = <T extends UnitsSlice & DemographicsSlice>(
  set: SetState<T>,
  _get: GetState<T>,
): UnitsSlice => ({
  units: [],
  nextUnitId: 1,
  conscriptToSquad: (squadId, count) => {
    const requested = clampInt(count, 0)
    if (requested <= 0) return 0
    if (!Number.isFinite(squadId) || squadId <= 0) return 0

    let conscripted = 0

    set((state) => {
      const nextPopulationByAge = { ...state.populationByAge }

      let remaining = requested
      for (const key of ['20-30', '30-40', '40-50'] as const) {
        if (remaining <= 0) break
        const available = nextPopulationByAge[key]
        const taken = Math.min(available, remaining)
        nextPopulationByAge[key] -= taken
        remaining -= taken
        conscripted += taken
      }

      if (conscripted <= 0) return {} as Partial<T>

      const newUnits: Unit[] = Array.from({ length: conscripted }, (_, i) => ({
        id: state.nextUnitId + i,
        team: 'player',
        x: randomInRange(-24, 24),
        y: randomInRange(-24, 24),
        targetX: randomInRange(-600, 600),
        targetY: randomInRange(-600, 600),
        squadId,
        hp: 100,
        maxHp: 100,
        attackDamage: 12,
        attackRange: 42,
        attackCooldownSeconds: 0.65,
        attackCooldownRemainingSeconds: randomInRange(0, 0.65),
      }))

      const nextPopulationTotal = Object.values(nextPopulationByAge).reduce(
        (sum, v) => sum + v,
        0,
      )

      return {
        populationByAge: nextPopulationByAge,
        populationTotal: nextPopulationTotal,
        units: [...state.units, ...newUnits],
        nextUnitId: state.nextUnitId + conscripted,
      } as Partial<T>
    })

    return conscripted
  },
})
