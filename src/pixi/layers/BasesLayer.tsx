import type { Graphics } from 'pixi.js'
import { useCallback } from 'react'
import { useStore } from '../../stores/useStore'

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

export const BasesLayer = () => {
  const playerBase = useStore((s) => s.playerBase)
  const enemyBases = useStore((s) => s.enemyBases)

  const drawBases = useCallback(
    (graphics: Graphics) => {
      graphics.clear()

      const drawBase = (
        x: number,
        y: number,
        {
          outerColor,
          innerColor,
          flagColor,
          hpRatio,
          hpColor,
        }: {
          outerColor: number
          innerColor: number
          flagColor: number
          hpRatio: number
          hpColor: number
        },
      ) => {
        graphics.setFillStyle({ color: outerColor })
        graphics.circle(x, y, 44)
        graphics.fill()

        graphics.setFillStyle({ color: innerColor })
        graphics.circle(x, y, 36)
        graphics.fill()

        graphics.setStrokeStyle({ color: 0xffffff, width: 2 })
        graphics.circle(x, y, 36)
        graphics.stroke()

        graphics.setFillStyle({ color: flagColor })
        graphics.rect(x - 6, y - 28, 12, 24)
        graphics.fill()

        graphics.setStrokeStyle({ color: hpColor, width: 4 })
        graphics.arc(
          x,
          y,
          52,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * clamp01(hpRatio),
        )
        graphics.stroke()
      }

      drawBase(playerBase.x, playerBase.y, {
        outerColor: 0x263238,
        innerColor: 0x90a4ae,
        flagColor: 0xffc107,
        hpRatio: playerBase.maxHp > 0 ? playerBase.hp / playerBase.maxHp : 0,
        hpColor: 0x66bb6a,
      })

      for (const base of enemyBases) {
        drawBase(base.x, base.y, {
          outerColor: 0x311b92,
          innerColor: 0x5e35b1,
          flagColor: 0xff5252,
          hpRatio: base.maxHp > 0 ? base.hp / base.maxHp : 0,
          hpColor: 0xff5252,
        })
      }
    },
    [enemyBases, playerBase],
  )

  return <pixiGraphics draw={drawBases} />
}
