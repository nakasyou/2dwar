import { useMemo } from 'react'
import { useStore } from '../stores/useStore'

export const ControlsHud = () => {
  const createSquad = useStore((s) => s.createSquad)
  const squads = useStore((s) => s.squads)
  const activeSquadId = useStore((s) => s.activeSquadId)
  const setActiveSquadId = useStore((s) => s.setActiveSquadId)

  const units = useStore((s) => s.units)

  const gameStatus = useStore((s) => s.gameStatus)
  const resetWar = useStore((s) => s.resetWar)

  const countsBySquadId = useMemo(() => {
    const map = new Map<number, number>()
    for (const unit of units) {
      if (unit.squadId === null) continue
      map.set(unit.squadId, (map.get(unit.squadId) ?? 0) + 1)
    }
    return map
  }, [units])

  return (
    <div className="pointer-events-auto select-none rounded bg-black/60 px-3 py-2 font-mono text-sm text-white shadow">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs text-white/80">Controls</div>
        {gameStatus === 'defeat' ? (
          <button
            type="button"
            className="rounded bg-red-500/60 px-2 py-1 text-xs hover:bg-red-500/80"
            onClick={resetWar}
          >
            Reset
          </button>
        ) : null}
      </div>

      <div className="mt-2 flex items-center gap-2">
        <select
          className="ui-select min-w-0 flex-1 rounded bg-white/10 px-2 py-1 text-xs text-white outline-none"
          value={activeSquadId ?? ''}
          onChange={(e) => {
            const next = e.target.value === '' ? null : Number(e.target.value)
            setActiveSquadId(Number.isFinite(next) ? (next as number) : null)
          }}
        >
          <option value="">No squad</option>
          {squads.map((squad) => {
            const count = countsBySquadId.get(squad.id) ?? 0
            const label = `${squad.name} (${count})`
            return (
              <option key={squad.id} value={squad.id}>
                {label}
              </option>
            )
          })}
        </select>
        <button
          type="button"
          className="rounded bg-white/10 px-2 py-1 text-xs hover:bg-white/20"
          onClick={() => {
            const id = createSquad()
            setActiveSquadId(id)
          }}
        >
          New
        </button>
      </div>
    </div>
  )
}
