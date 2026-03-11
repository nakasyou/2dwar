import { extend } from '@pixi/react'
import type { Graphics } from 'pixi.js'
import { Text } from 'pixi.js'
import { useCallback, useMemo } from 'react'
import { useStore } from '../../stores/useStore'
import { computeSquadFrame } from '../squadFrame'

extend({ Text })

export const SquadsLayer = () => {
  const squads = useStore((s) => s.squads)
  const units = useStore((s) => s.units)
  const activeSquadId = useStore((s) => s.activeSquadId)
  const moveTargetingSquadId = useStore((s) => s.moveTargetingSquadId)

  const frames = useMemo(
    () =>
      squads.map((squad) => ({
        squad,
        ...computeSquadFrame(squad, units),
      })),
    [squads, units],
  )

  const drawSquads = useCallback(
    (graphics: Graphics) => {
      graphics.clear()
      if (frames.length === 0) return

      for (const { squad, frameRect, labelRect } of frames) {
        const isActive = squad.id === activeSquadId
        const isTargeting = squad.id === moveTargetingSquadId

        graphics.setStrokeStyle({
          color: isTargeting ? 0xff6d00 : isActive ? 0x00e5ff : 0xffffff,
          width: isTargeting ? 3 : isActive ? 2 : 1,
          alpha: isTargeting ? 0.65 : isActive ? 0.5 : 0.25,
        })
        graphics.rect(
          frameRect.x,
          frameRect.y,
          frameRect.width,
          frameRect.height,
        )
        graphics.stroke()

        graphics.setFillStyle({ color: 0x000000, alpha: 0.35 })
        graphics.rect(
          labelRect.x,
          labelRect.y,
          labelRect.width,
          labelRect.height,
        )
        graphics.fill()
        graphics.setStrokeStyle({ color: 0xffffff, width: 1, alpha: 0.2 })
        graphics.rect(
          labelRect.x,
          labelRect.y,
          labelRect.width,
          labelRect.height,
        )
        graphics.stroke()

        if (squad.destinationX !== null && squad.destinationY !== null) {
          graphics.setStrokeStyle({ color: 0xffc107, width: 2 })
          graphics
            .moveTo(squad.x, squad.y)
            .lineTo(squad.destinationX, squad.destinationY)
            .stroke()

          graphics.setFillStyle({ color: 0xffc107, alpha: 0.9 })
          const dx = squad.destinationX - squad.x
          const dy = squad.destinationY - squad.y
          const angle = Math.atan2(dy, dx)
          const tipX = squad.destinationX
          const tipY = squad.destinationY
          const backX = tipX - Math.cos(angle) * 12
          const backY = tipY - Math.sin(angle) * 12
          const leftX = backX + Math.cos(angle + Math.PI / 2) * 7
          const leftY = backY + Math.sin(angle + Math.PI / 2) * 7
          const rightX = backX + Math.cos(angle - Math.PI / 2) * 7
          const rightY = backY + Math.sin(angle - Math.PI / 2) * 7

          graphics.moveTo(tipX, tipY)
          graphics.lineTo(leftX, leftY)
          graphics.lineTo(rightX, rightY)
          graphics.lineTo(tipX, tipY)
          graphics.fill()
        }
      }
    },
    [activeSquadId, frames, moveTargetingSquadId],
  )

  return (
    <pixiContainer>
      <pixiGraphics draw={drawSquads} />
      {frames.map(({ squad, labelRect }) => (
        <pixiText
          key={squad.id}
          text={String(squad.id)}
          x={labelRect.x + labelRect.width / 2}
          y={labelRect.y + labelRect.height / 2}
          anchor={0.5}
          style={{
            fontFamily: 'monospace',
            fontSize: 12,
            fill: 0xffffff,
            align: 'center',
          }}
          alpha={0.85}
        />
      ))}
    </pixiContainer>
  )
}
