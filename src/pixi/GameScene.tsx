import { extend, useApplication } from '@pixi/react'
import { Container, Graphics } from 'pixi.js'
import { useCallback, useEffect, useRef } from 'react'
import { GROUND_SIZE } from '../game/world'
import { useStore } from '../stores/useStore'
import { BasesLayer } from './layers/BasesLayer'
import { SquadsLayer } from './layers/SquadsLayer'
import { TerrainLayer } from './layers/TerrainLayer'
import { UnitsLayer } from './layers/UnitsLayer'
import { useWorldControls } from './useWorldControls'

extend({ Container, Graphics })

export const GameScene = () => {
  const { app, isInitialised } = useApplication()
  const worldRef = useRef<Container>(null)
  const lastScreenSizeRef = useRef<{ width: number; height: number } | null>(
    null,
  )

  const drawGround = useCallback((graphics: Graphics) => {
    const half = GROUND_SIZE / 2

    graphics.clear()
    graphics.setFillStyle({ color: 0x2e7d32 })
    graphics.rect(-half, -half, GROUND_SIZE, GROUND_SIZE)
    graphics.fill()
  }, [])

  useEffect(() => {
    if (!isInitialised) return
    const world = worldRef.current
    if (!world) return

    const screen = app.screen
    world.position.set(screen.width / 2, screen.height / 2)
    world.scale.set(1)
    lastScreenSizeRef.current = { width: screen.width, height: screen.height }
  }, [app, isInitialised])

  useEffect(() => {
    if (!isInitialised) return
    const onTick = () => {
      useStore.getState().tick(app.ticker.deltaMS / 1000)
    }

    app.ticker.add(onTick)
    return () => {
      app.ticker.remove(onTick)
    }
  }, [app, isInitialised])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      useStore.getState().cancelMoveTargeting()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  useWorldControls({ app, isInitialised, worldRef, lastScreenSizeRef })

  return (
    <pixiContainer ref={worldRef}>
      <pixiGraphics draw={drawGround} />
      <TerrainLayer />
      <BasesLayer />
      <SquadsLayer />
      <UnitsLayer />
    </pixiContainer>
  )
}
