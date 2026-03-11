import { create } from 'zustand'

import {
  type BaseSlice,
  createInitialState as createBaseInitialState,
} from './slices/baseSlice'
import {
  createInitialState as createDemographicsInitialState,
  type DemographicsSlice,
} from './slices/demographicsSlice'
import {
  createInitialState as createResourcesInitialState,
  type ResourcesSlice,
} from './slices/resourcesSlice'
import {
  createInitialState as createSquadsInitialState,
  type SquadsSlice,
} from './slices/squadsSlice'
import {
  createInitialState as createTerrainInitialState,
  type TerrainSlice,
} from './slices/terrainSlice'
import {
  createInitialState as createTickInitialState,
  type TickSlice,
} from './slices/tickSlice'
import {
  createInitialState as createUiInitialState,
  type UiSlice,
} from './slices/uiSlice'
import {
  createInitialState as createUnitsInitialState,
  type UnitsSlice,
} from './slices/unitsSlice'

export type GameState = BaseSlice &
  DemographicsSlice &
  ResourcesSlice &
  TerrainSlice &
  TickSlice &
  SquadsSlice &
  UiSlice &
  UnitsSlice

export const useStore = create<GameState>((set, get) => ({
  ...createBaseInitialState<GameState>(set, get),
  ...createDemographicsInitialState<GameState>(set, get),
  ...createResourcesInitialState<GameState>(set, get),
  ...createTerrainInitialState<GameState>(set, get),
  ...createTickInitialState<GameState>(set, get),
  ...createSquadsInitialState<GameState>(set, get),
  ...createUiInitialState<GameState>(set, get),
  ...createUnitsInitialState<GameState>(set, get),
}))
