import type { Graphics } from 'pixi.js'
import { useCallback } from 'react'
import { useStore } from '../../stores/useStore'

export const TerrainLayer = () => {
  const terrain = useStore((s) => s.terrain)

  const drawTerrain = useCallback(
    (graphics: Graphics) => {
      graphics.clear()

      for (const lake of terrain.lakes) {
        graphics.setFillStyle({ color: 0x1565c0, alpha: 0.55 })
        graphics.circle(lake.x, lake.y, lake.radius)
        graphics.fill()

        graphics.setStrokeStyle({ color: 0x0d47a1, width: 2, alpha: 0.5 })
        graphics.circle(lake.x, lake.y, lake.radius)
        graphics.stroke()
      }

      for (const river of terrain.rivers) {
        const points = river.points
        if (points.length < 2) continue
        const first = points[0]
        if (!first) continue

        graphics.setStrokeStyle({
          color: 0x1e88e5,
          width: river.width,
          alpha: 0.35,
          cap: 'round',
          join: 'round',
        })

        graphics.moveTo(first.x, first.y)
        for (let i = 1; i < points.length; i++) {
          const p = points[i]
          if (!p) continue
          graphics.lineTo(p.x, p.y)
        }
        graphics.stroke()

        graphics.setStrokeStyle({
          color: 0x0d47a1,
          width: 2,
          alpha: 0.45,
          cap: 'round',
          join: 'round',
        })
        graphics.moveTo(first.x, first.y)
        for (let i = 1; i < points.length; i++) {
          const p = points[i]
          if (!p) continue
          graphics.lineTo(p.x, p.y)
        }
        graphics.stroke()
      }
    },
    [terrain],
  )

  return <pixiGraphics draw={drawTerrain} />
}
