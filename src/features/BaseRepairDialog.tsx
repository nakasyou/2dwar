import * as Dialog from '@radix-ui/react-dialog'
import { useEffect } from 'react'
import { getBaseRepairCost } from '../stores/slices/baseSlice'
import { useStore } from '../stores/useStore'

export const BaseRepairDialog = () => {
  const baseDialogBaseId = useStore((s) => s.baseDialogBaseId)
  const closeBaseDialog = useStore((s) => s.closeBaseDialog)
  const playerBase = useStore((s) => s.playerBase)
  const money = useStore((s) => s.money)
  const repairPlayerBase = useStore((s) => s.repairPlayerBase)

  useEffect(() => {
    if (baseDialogBaseId !== null && baseDialogBaseId !== playerBase.id) {
      closeBaseDialog()
    }
  }, [baseDialogBaseId, closeBaseDialog, playerBase.id])

  if (baseDialogBaseId === null) return null

  const repairCost = getBaseRepairCost(playerBase)
  const canRepair = repairCost > 0 && money >= repairCost
  const missingHp = Math.max(0, playerBase.maxHp - playerBase.hp)

  return (
    <Dialog.Root
      open={baseDialogBaseId !== null}
      onOpenChange={(open) => {
        if (!open) closeBaseDialog()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-lg border border-slate-700/80 bg-slate-950/95 p-4 text-slate-100 shadow-xl">
          <Dialog.Title className="text-lg font-semibold tracking-wide">
            Base Repair
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-slate-300">
            Repair the base to full health.
          </Dialog.Description>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">HP</span>
              <span>
                {Math.floor(playerBase.hp)} / {playerBase.maxHp}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Missing</span>
              <span>{Math.floor(missingHp)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Cost</span>
              <span>{repairCost}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">Money</span>
              <span>{Math.floor(money)}</span>
            </div>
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
                repairPlayerBase()
              }}
              disabled={!canRepair}
              className="rounded bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-300"
            >
              Repair
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
