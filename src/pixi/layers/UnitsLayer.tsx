import type { Graphics } from 'pixi.js'
import { useCallback } from 'react'
import { useStore } from '../../stores/useStore'

export const UnitsLayer = () => {
  const units = useStore((s) => s.units)
  const squads = useStore((s) => s.squads)

  const drawUnits = useCallback(
    (graphics: Graphics) => {
      graphics.clear()
      if (units.length === 0) return

      const leaderIds = new Set<number>()
      for (const squad of squads) {
        if (squad.leaderUnitId !== null) leaderIds.add(squad.leaderUnitId)
      }

      graphics.setFillStyle({ color: 0xab47bc })
      for (const unit of units) {
        if (unit.team !== 'enemy') continue
        graphics.circle(unit.x, unit.y, 6)
      }
      graphics.fill()

      graphics.setFillStyle({ color: 0x64b5f6 })
      for (const unit of units) {
        if (unit.team !== 'player') continue
        if (leaderIds.has(unit.id)) continue
        graphics.circle(unit.x, unit.y, 6)
      }
      graphics.fill()

      if (leaderIds.size > 0) {
        graphics.setFillStyle({ color: 0xef5350 })
        for (const unit of units) {
          if (unit.team !== 'player') continue
          if (!leaderIds.has(unit.id)) continue
          graphics.circle(unit.x, unit.y, 7)
        }
        graphics.fill()
      }

      graphics.setFillStyle({ color: 0x000000, alpha: 0.6 })
      for (const unit of units) {
        graphics.rect(unit.x - 8, unit.y - 14, 16, 3)
      }
      graphics.fill()

      graphics.setFillStyle({ color: 0x66bb6a })
      for (const unit of units) {
        if (unit.team !== 'player') continue
        const ratio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 0
        graphics.rect(
          unit.x - 8,
          unit.y - 14,
          16 * Math.max(0, Math.min(1, ratio)),
          3,
        )
      }
      graphics.fill()

      graphics.setFillStyle({ color: 0xff5252 })
      for (const unit of units) {
        if (unit.team !== 'enemy') continue
        const ratio = unit.maxHp > 0 ? unit.hp / unit.maxHp : 0
        graphics.rect(
          unit.x - 8,
          unit.y - 14,
          16 * Math.max(0, Math.min(1, ratio)),
          3,
        )
      }
      graphics.fill()
    },
    [squads, units],
  )

  return <pixiGraphics draw={drawUnits} />
}
