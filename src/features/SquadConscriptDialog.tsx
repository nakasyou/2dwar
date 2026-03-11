import * as Dialog from '@radix-ui/react-dialog'
import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../stores/useStore'

const DEFAULT_CONSCRIPT_COUNT = 10

const sumAvailableRecruits = (populationByAge: Record<string, number>) =>
  (populationByAge['20-30'] ?? 0) +
  (populationByAge['30-40'] ?? 0) +
  (populationByAge['40-50'] ?? 0)

export const SquadConscriptDialog = () => {
  const squadDialogSquadId = useStore((s) => s.squadDialogSquadId)
  const closeSquadDialog = useStore((s) => s.closeSquadDialog)
  const squads = useStore((s) => s.squads)
  const units = useStore((s) => s.units)
  const populationByAge = useStore((s) => s.populationByAge)
  const conscriptToSquad = useStore((s) => s.conscriptToSquad)
  const [count, setCount] = useState(DEFAULT_CONSCRIPT_COUNT)

  useEffect(() => {
    if (squadDialogSquadId !== null) {
      setCount(DEFAULT_CONSCRIPT_COUNT)
    }
  }, [squadDialogSquadId])

  const squad = useMemo(
    () => squads.find((s) => s.id === squadDialogSquadId) ?? null,
    [squadDialogSquadId, squads],
  )

  useEffect(() => {
    if (squadDialogSquadId !== null && !squad) {
      closeSquadDialog()
    }
  }, [closeSquadDialog, squad, squadDialogSquadId])

  if (!squad) return null

  const available = sumAvailableRecruits(populationByAge)
  const assignedCount = units.reduce(
    (sum, unit) => sum + (unit.squadId === squad.id ? 1 : 0),
    0,
  )
  const requestCount = Number.isFinite(count) ? Math.max(0, count) : 0
  const canConscript = requestCount > 0 && available > 0

  return (
    <Dialog.Root
      open={squadDialogSquadId !== null}
      onOpenChange={(open) => {
        if (!open) closeSquadDialog()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-700/80 bg-slate-950/95 p-4 text-slate-100 shadow-xl">
          <Dialog.Title className="text-lg font-semibold tracking-wide">
            {squad.name}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-slate-300">
            Conscript units into this squad.
          </Dialog.Description>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Members</span>
              <span>{assignedCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Available</span>
              <span>{available}</span>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <label
              className="block text-xs text-slate-400"
              htmlFor="conscript-count"
            >
              Conscript count
            </label>
            <input
              id="conscript-count"
              type="number"
              min={0}
              step={1}
              value={count}
              onChange={(event) => {
                const next = Number(event.target.value)
                setCount(Number.isNaN(next) ? 0 : Math.floor(next))
              }}
              className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <div className="mt-5 flex items-center justify-between">
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded border border-slate-700 px-3 py-1.5 text-sm text-slate-200 transition hover:border-slate-500"
              >
                Close
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={() => {
                conscriptToSquad(squad.id, requestCount)
              }}
              disabled={!canConscript}
              className="rounded bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
            >
              Conscript
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
