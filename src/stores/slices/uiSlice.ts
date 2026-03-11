import type { StoreApi } from 'zustand'

export interface UiSlice {
  moveTargetingSquadId: number | null
  baseDialogBaseId: number | null
  squadDialogSquadId: number | null
  beginMoveTargeting: (squadId: number) => void
  cancelMoveTargeting: () => void
  openBaseDialog: (baseId: number) => void
  closeBaseDialog: () => void
  openSquadDialog: (squadId: number) => void
  closeSquadDialog: () => void
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

export const createInitialState = <T extends UiSlice>(
  set: SetState<T>,
  _get: GetState<T>,
): UiSlice => ({
  moveTargetingSquadId: null,
  baseDialogBaseId: null,
  squadDialogSquadId: null,
  beginMoveTargeting: (squadId) => {
    set({ moveTargetingSquadId: squadId } as Partial<T>)
  },
  cancelMoveTargeting: () => {
    set({ moveTargetingSquadId: null } as Partial<T>)
  },
  openBaseDialog: (baseId) => {
    set({ baseDialogBaseId: baseId } as Partial<T>)
  },
  closeBaseDialog: () => {
    set({ baseDialogBaseId: null } as Partial<T>)
  },
  openSquadDialog: (squadId) => {
    set({ squadDialogSquadId: squadId } as Partial<T>)
  },
  closeSquadDialog: () => {
    set({ squadDialogSquadId: null } as Partial<T>)
  },
})
