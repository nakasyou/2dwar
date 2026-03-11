import type { StoreApi } from 'zustand'
import type { Terrain } from '../../game/terrain'
import { generateTerrain } from '../../game/terrain'

export interface TerrainSlice {
  terrain: Terrain
  regenerateTerrain: () => void
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

export const createInitialState = <T extends TerrainSlice>(
  set: SetState<T>,
  _get: GetState<T>,
): TerrainSlice => ({
  terrain: generateTerrain(),
  regenerateTerrain: () => {
    set({ terrain: generateTerrain() } as Partial<T>)
  },
})
