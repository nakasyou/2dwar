import type { StoreApi } from 'zustand'

export interface ResourcesSlice {
  money: number
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

export const createInitialState = <T extends ResourcesSlice>(
  _set: SetState<T>,
  _get: GetState<T>,
): ResourcesSlice => ({
  money: 0,
})
