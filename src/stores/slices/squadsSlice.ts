import type { StoreApi } from 'zustand'

export type SquadEngageTarget =
  | { kind: 'unit'; id: number }
  | { kind: 'base'; id: number }
  | null

export interface Squad {
  id: number
  name: string
  x: number
  y: number
  targetX: number
  targetY: number
  destinationX: number | null
  destinationY: number | null
  routeFromX: number | null
  routeFromY: number | null
  leaderUnitId: number | null
  engageTarget: SquadEngageTarget
}

export interface SquadsSlice {
  squads: Squad[]
  nextSquadId: number
  activeSquadId: number | null
  createSquad: (name?: string) => number
  setActiveSquadId: (squadId: number | null) => void
  orderSquadMove: (squadId: number, x: number, y: number) => void
  clearSquadDestination: (squadId: number) => void
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

const randomInRange = (min: number, max: number) =>
  min + Math.random() * (max - min)

export const createInitialState = <T extends SquadsSlice>(
  set: SetState<T>,
  get: GetState<T>,
): SquadsSlice => ({
  squads: [],
  nextSquadId: 1,
  activeSquadId: null,
  createSquad: (name) => {
    const trimmed = (name ?? '').trim()
    const squadName =
      trimmed.length > 0 ? trimmed : `Squad ${get().nextSquadId}`

    const newId = get().nextSquadId
    set((state) => {
      const squad: Squad = {
        id: newId,
        name: squadName,
        x: randomInRange(-18, 18),
        y: randomInRange(-18, 18),
        targetX: randomInRange(-600, 600),
        targetY: randomInRange(-600, 600),
        destinationX: null,
        destinationY: null,
        routeFromX: null,
        routeFromY: null,
        leaderUnitId: null,
        engageTarget: null,
      }

      return {
        squads: [...state.squads, squad],
        nextSquadId: state.nextSquadId + 1,
        activeSquadId: state.activeSquadId ?? newId,
      } as Partial<T>
    })

    return newId
  },
  setActiveSquadId: (squadId) => {
    set((state) => {
      if (squadId === null) {
        return { activeSquadId: null } as Partial<T>
      }

      const exists = state.squads.some((s) => s.id === squadId)
      return { activeSquadId: exists ? squadId : null } as Partial<T>
    })
  },
  orderSquadMove: (squadId, x, y) => {
    if (!Number.isFinite(squadId) || squadId <= 0) return
    if (!Number.isFinite(x) || !Number.isFinite(y)) return

    set((state) => {
      const exists = state.squads.some((s) => s.id === squadId)
      if (!exists) return {} as Partial<T>

      return {
        squads: state.squads.map((squad) => {
          if (squad.id !== squadId) return squad
          return {
            ...squad,
            engageTarget: null,
            routeFromX: squad.x,
            routeFromY: squad.y,
            destinationX: x,
            destinationY: y,
            targetX: x,
            targetY: y,
          }
        }),
      } as Partial<T>
    })
  },
  clearSquadDestination: (squadId) => {
    if (!Number.isFinite(squadId) || squadId <= 0) return
    set((state) => {
      const exists = state.squads.some((s) => s.id === squadId)
      if (!exists) return {} as Partial<T>
      return {
        squads: state.squads.map((squad) => {
          if (squad.id !== squadId) return squad
          return {
            ...squad,
            destinationX: null,
            destinationY: null,
            routeFromX: null,
            routeFromY: null,
          }
        }),
      } as Partial<T>
    })
  },
})
