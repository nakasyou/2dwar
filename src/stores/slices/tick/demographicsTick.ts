import {
  AGE_BUCKET_SPANS_YEARS,
  AGE_BUCKET_TRANSITIONS,
  AGE_BUCKETS,
  type AgeBucket,
  type DemographicsSlice,
} from '../demographicsSlice'

const BIRTHS_PER_PERSON_20_TO_40_PER_YEAR = 0.3
export const SIM_YEARS_PER_SEC = 0.03
const DEATHS_PER_PERSON_PER_YEAR: Record<AgeBucket, number> = {
  '0-10': 0.001,
  '10-20': 0.002,
  '20-30': 0.003,
  '30-40': 0.005,
  '40-50': 0.01,
  '50-60': 0.03,
  '60-70': 0.1,
  '70-100': 0.2,
}

const clampInt = (value: number, min: number) =>
  Math.max(min, Math.floor(value))

const ageOneStep = (
  fromKey: AgeBucket,
  toKey: AgeBucket,
  dtSeconds: number,
  state: DemographicsSlice,
) => {
  const spanYears = AGE_BUCKET_SPANS_YEARS[fromKey]
  const count = state.populationByAge[fromKey]
  const flowFloat =
    (count / spanYears) * SIM_YEARS_PER_SEC * dtSeconds +
    state.agingBufferByAge[fromKey]
  const flow = Math.min(count, clampInt(flowFloat, 0))

  state.populationByAge[fromKey] -= flow
  state.populationByAge[toKey] += flow
  state.agingBufferByAge[fromKey] = flowFloat - flow
}

const ageOut = (
  key: AgeBucket,
  dtSeconds: number,
  state: DemographicsSlice,
) => {
  const spanYears = AGE_BUCKET_SPANS_YEARS[key]
  const count = state.populationByAge[key]
  const outFloat =
    (count / spanYears) * SIM_YEARS_PER_SEC * dtSeconds +
    state.agingBufferByAge[key]
  const out = Math.min(count, clampInt(outFloat, 0))

  state.populationByAge[key] -= out
  state.agingBufferByAge[key] = outFloat - out
}

const applyDeaths = (
  key: AgeBucket,
  dtYears: number,
  state: DemographicsSlice,
) => {
  const count = state.populationByAge[key]
  if (count <= 0) return

  const deathsFloat =
    count * DEATHS_PER_PERSON_PER_YEAR[key] * dtYears +
    state.deathBufferByAge[key]
  const deaths = Math.min(count, clampInt(deathsFloat, 0))

  state.populationByAge[key] -= deaths
  state.deathBufferByAge[key] = deathsFloat - deaths
}

const sumPopulation = (state: DemographicsSlice) =>
  AGE_BUCKETS.reduce((sum, key) => sum + state.populationByAge[key], 0)

export const tickDemographics = (
  dtSeconds: number,
  next: Pick<
    DemographicsSlice,
    | 'populationByAge'
    | 'populationTotal'
    | 'birthBuffer'
    | 'agingBufferByAge'
    | 'deathBufferByAge'
  >,
) => {
  const demographicState: DemographicsSlice = {
    populationByAge: next.populationByAge,
    populationTotal: next.populationTotal,
    birthBuffer: next.birthBuffer,
    agingBufferByAge: next.agingBufferByAge,
    deathBufferByAge: next.deathBufferByAge,
  }

  const population20To40 =
    demographicState.populationByAge['20-30'] +
    demographicState.populationByAge['30-40']
  const dtYears = SIM_YEARS_PER_SEC * dtSeconds
  const birthsFloat =
    population20To40 * BIRTHS_PER_PERSON_20_TO_40_PER_YEAR * dtYears +
    demographicState.birthBuffer
  const births = clampInt(birthsFloat, 0)
  demographicState.birthBuffer = birthsFloat - births
  demographicState.populationByAge['0-10'] += births

  for (const [fromKey, toKey] of AGE_BUCKET_TRANSITIONS) {
    ageOneStep(fromKey, toKey, dtSeconds, demographicState)
  }

  ageOut('70-100', dtSeconds, demographicState)

  for (const key of AGE_BUCKETS) {
    applyDeaths(key, dtYears, demographicState)
  }

  const populationTotal = sumPopulation(demographicState)
  demographicState.populationTotal = populationTotal

  return { dtYears, populationTotal, birthBuffer: demographicState.birthBuffer }
}
