import type { StoreApi } from 'zustand'

export const AGE_BUCKETS = [
  '0-10',
  '10-20',
  '20-30',
  '30-40',
  '40-50',
  '50-60',
  '60-70',
  '70-100',
] as const

export type AgeBucket = (typeof AGE_BUCKETS)[number]

export const AGE_BUCKET_SPANS_YEARS: Record<AgeBucket, number> = {
  '0-10': 10,
  '10-20': 10,
  '20-30': 10,
  '30-40': 10,
  '40-50': 10,
  '50-60': 10,
  '60-70': 10,
  '70-100': 30,
}

export const AGE_BUCKET_TRANSITIONS: ReadonlyArray<
  readonly [AgeBucket, AgeBucket]
> = [
  ['0-10', '10-20'],
  ['10-20', '20-30'],
  ['20-30', '30-40'],
  ['30-40', '40-50'],
  ['40-50', '50-60'],
  ['50-60', '60-70'],
  ['60-70', '70-100'],
]

export type PopulationByAge = Record<AgeBucket, number>

export interface DemographicsSlice {
  populationByAge: PopulationByAge
  populationTotal: number
  birthBuffer: number
  agingBufferByAge: Record<AgeBucket, number>
  deathBufferByAge: Record<AgeBucket, number>
}

type SetState<T> = StoreApi<T>['setState']
type GetState<T> = StoreApi<T>['getState']

const initialPopulationByAge: PopulationByAge = {
  '0-10': 50,
  '10-20': 50,
  '20-30': 50,
  '30-40': 50,
  '40-50': 50,
  '50-60': 50,
  '60-70': 50,
  '70-100': 50,
}

const sumPopulation = (populationByAge: PopulationByAge) =>
  AGE_BUCKETS.reduce((sum, key) => sum + populationByAge[key], 0)

export const createInitialState = <T extends DemographicsSlice>(
  _set: SetState<T>,
  _get: GetState<T>,
): DemographicsSlice => ({
  populationByAge: initialPopulationByAge,
  populationTotal: sumPopulation(initialPopulationByAge),
  birthBuffer: 0,
  agingBufferByAge: AGE_BUCKETS.reduce(
    (acc, key) => {
      acc[key] = 0
      return acc
    },
    {} as Record<AgeBucket, number>,
  ),
  deathBufferByAge: AGE_BUCKETS.reduce(
    (acc, key) => {
      acc[key] = 0
      return acc
    },
    {} as Record<AgeBucket, number>,
  ),
})
