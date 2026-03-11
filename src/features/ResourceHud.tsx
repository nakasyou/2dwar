import { useStore } from '../stores/useStore'

export const ResourceHud = () => {
  const money = useStore((s) => s.money)
  const simYears = useStore((s) => s.simYears)
  const populationTotal = useStore((s) => s.populationTotal)
  const playerBase = useStore((s) => s.playerBase)
  const enemyBases = useStore((s) => s.enemyBases)
  const gameStatus = useStore((s) => s.gameStatus)

  return (
    <div className="pointer-events-none select-none rounded bg-black/60 px-3 py-2 font-mono text-sm text-white">
      <div>Year: {simYears.toFixed(1)}</div>
      <div>Money: {Math.floor(money)}</div>
      <div>Pop: {populationTotal}</div>
      <div>
        Base HP: {Math.floor(playerBase.hp)}/{playerBase.maxHp}
      </div>
      <div>Enemy Bases: {enemyBases.length}</div>
      {gameStatus === 'defeat' ? (
        <div className="text-red-300">DEFEAT</div>
      ) : null}
    </div>
  )
}
