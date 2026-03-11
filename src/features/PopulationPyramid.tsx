import { AGE_BUCKETS } from '../stores/slices/demographicsSlice'
import { useStore } from '../stores/useStore'

export const PopulationPyramid = () => {
  const populationByAge = useStore((s) => s.populationByAge)

  const rows = [...AGE_BUCKETS].reverse()
  const max = rows.reduce((m, key) => Math.max(m, populationByAge[key]), 0)

  return (
    <div className="pointer-events-none select-none rounded bg-black/60 px-3 py-2 font-mono text-xs text-white">
      <div className="mb-2 text-sm">Population Pyramid</div>
      <div className="flex flex-col gap-1">
        {rows.map((key) => {
          const count = populationByAge[key]
          const widthPercent = max === 0 ? 0 : (count / max) * 100

          return (
            <div key={key} className="flex items-center gap-2">
              <div className="w-14 text-right text-white/80">{key}</div>
              <div className="h-3 flex-1 overflow-hidden rounded bg-white/10">
                <div
                  className="h-3 rounded bg-emerald-400/80"
                  style={{ width: `${widthPercent}%` }}
                />
              </div>
              <div className="w-10 text-right tabular-nums">{count}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
