import type { Application, FederatedPointerEvent } from 'pixi.js'
import { type Container, Point } from 'pixi.js'
import type { RefObject } from 'react'
import { useEffect, useRef } from 'react'
import { useStore } from '../stores/useStore'
import { computeSquadFrame, isPointInRect } from './squadFrame'

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const DRAG_START_THRESHOLD_PX = 4
const SQUAD_CLICK_RADIUS = 26
const DESTINATION_CLICK_RADIUS = 16
const BASE_CLICK_RADIUS = 52

type Params = {
  app: Application
  isInitialised: boolean
  worldRef: RefObject<Container | null>
  lastScreenSizeRef: RefObject<{ width: number; height: number } | null>
}

export const useWorldControls = ({
  app,
  isInitialised,
  worldRef,
  lastScreenSizeRef,
}: Params) => {
  const dragStartRef = useRef<Point | null>(null)
  const lastDragPointRef = useRef<Point | null>(null)
  const hasDraggedRef = useRef(false)

  useEffect(() => {
    if (!isInitialised) return
    const world = worldRef.current
    if (!world) return

    app.stage.eventMode = 'static'
    app.stage.hitArea = app.screen

    const toWorldPoint = (screenPoint: Point) => {
      const scale = world.scale.x
      return new Point(
        (screenPoint.x - world.position.x) / scale,
        (screenPoint.y - world.position.y) / scale,
      )
    }

    const pickSquadAt = (worldPoint: Point) => {
      const { squads, units } = useStore.getState()

      const unitById = new Map<number, (typeof units)[number]>()
      for (const unit of units) unitById.set(unit.id, unit)

      for (const squad of squads) {
        if (squad.leaderUnitId === null) continue
        const leader = unitById.get(squad.leaderUnitId) ?? null
        if (!leader) continue

        const dx = leader.x - worldPoint.x
        const dy = leader.y - worldPoint.y
        const distSq = dx * dx + dy * dy
        if (distSq <= SQUAD_CLICK_RADIUS * SQUAD_CLICK_RADIUS) return squad.id
      }

      let best: { id: number; distSq: number } | null = null

      for (const squad of squads) {
        const { frameRect, labelRect } = computeSquadFrame(squad, units)
        if (
          isPointInRect(frameRect, worldPoint.x, worldPoint.y) ||
          isPointInRect(labelRect, worldPoint.x, worldPoint.y)
        ) {
          return squad.id
        }

        const dx = squad.x - worldPoint.x
        const dy = squad.y - worldPoint.y
        const distSq = dx * dx + dy * dy
        if (distSq > SQUAD_CLICK_RADIUS * SQUAD_CLICK_RADIUS) continue
        if (!best || distSq < best.distSq) best = { id: squad.id, distSq }
      }
      return best?.id ?? null
    }

    const pickBaseAt = (worldPoint: Point) => {
      const { playerBase } = useStore.getState()
      const dx = playerBase.x - worldPoint.x
      const dy = playerBase.y - worldPoint.y
      const distSq = dx * dx + dy * dy
      if (distSq <= BASE_CLICK_RADIUS * BASE_CLICK_RADIUS) return playerBase.id
      return null
    }

    const pickDestinationAt = (worldPoint: Point) => {
      const { squads } = useStore.getState()
      let best: { id: number; distSq: number } | null = null

      for (const squad of squads) {
        if (squad.destinationX === null || squad.destinationY === null) continue
        const dx = squad.destinationX - worldPoint.x
        const dy = squad.destinationY - worldPoint.y
        const distSq = dx * dx + dy * dy
        if (distSq > DESTINATION_CLICK_RADIUS * DESTINATION_CLICK_RADIUS)
          continue
        if (!best || distSq < best.distSq) best = { id: squad.id, distSq }
      }

      return best?.id ?? null
    }

    const stopDragging = () => {
      dragStartRef.current = null
      lastDragPointRef.current = null
      hasDraggedRef.current = false
    }

    const onPointerDown = (event: FederatedPointerEvent) => {
      if (event.button !== 0) return
      dragStartRef.current = event.global.clone()
      lastDragPointRef.current = event.global.clone()
      hasDraggedRef.current = false
    }

    const onPointerMove = (event: FederatedPointerEvent) => {
      const dragStart = dragStartRef.current
      const last = lastDragPointRef.current
      if (!dragStart || !last) return

      const next = event.global
      const dxStart = next.x - dragStart.x
      const dyStart = next.y - dragStart.y

      if (!hasDraggedRef.current) {
        if (
          dxStart * dxStart + dyStart * dyStart <
          DRAG_START_THRESHOLD_PX * DRAG_START_THRESHOLD_PX
        ) {
          return
        }
        hasDraggedRef.current = true
      }

      world.position.x += next.x - last.x
      world.position.y += next.y - last.y
      lastDragPointRef.current = next.clone()
    }

    const onPointerUp = (event: FederatedPointerEvent) => {
      const didDrag = hasDraggedRef.current
      stopDragging()
      if (event.button !== 0) return
      if (didDrag) return

      const worldPoint = toWorldPoint(event.global)
      const state = useStore.getState()

      if (state.moveTargetingSquadId !== null) {
        state.orderSquadMove(
          state.moveTargetingSquadId,
          worldPoint.x,
          worldPoint.y,
        )
        state.cancelMoveTargeting()
        return
      }

      const clickedDestinationSquadId = pickDestinationAt(worldPoint)
      if (clickedDestinationSquadId !== null) {
        state.clearSquadDestination(clickedDestinationSquadId)
        return
      }

      const clickedBaseId = pickBaseAt(worldPoint)
      if (clickedBaseId !== null) {
        state.openBaseDialog(clickedBaseId)
        return
      }

      const clickedSquadId = pickSquadAt(worldPoint)
      if (clickedSquadId !== null) {
        state.setActiveSquadId(clickedSquadId)
        state.cancelMoveTargeting()
        state.openSquadDialog(clickedSquadId)
      }
    }

    app.stage.on('pointerdown', onPointerDown)
    app.stage.on('pointermove', onPointerMove)
    app.stage.on('pointerup', onPointerUp)
    app.stage.on('pointerupoutside', onPointerUp)

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()

      const canvas = app.canvas
      const rect = canvas.getBoundingClientRect()
      const pointer = new Point(
        ((event.clientX - rect.left) / rect.width) * app.screen.width,
        ((event.clientY - rect.top) / rect.height) * app.screen.height,
      )

      const oldScale = world.scale.x
      const zoom = 1.0015 ** -event.deltaY
      const newScale = clamp(oldScale * zoom, 0.25, 4)
      const factor = newScale / oldScale

      world.position.x = world.position.x * factor + pointer.x * (1 - factor)
      world.position.y = world.position.y * factor + pointer.y * (1 - factor)
      world.scale.set(newScale)
    }

    const canvas = app.canvas
    canvas.addEventListener('wheel', onWheel, { passive: false })

    const onResize = () => {
      requestAnimationFrame(() => {
        const last = lastScreenSizeRef.current
        const screen = app.screen

        app.stage.hitArea = screen

        if (!last) {
          lastScreenSizeRef.current = {
            width: screen.width,
            height: screen.height,
          }
          return
        }

        const dx = screen.width / 2 - last.width / 2
        const dy = screen.height / 2 - last.height / 2
        world.position.x += dx
        world.position.y += dy

        lastScreenSizeRef.current = {
          width: screen.width,
          height: screen.height,
        }
      })
    }

    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      canvas.removeEventListener('wheel', onWheel)

      app.stage.off('pointerdown', onPointerDown)
      app.stage.off('pointermove', onPointerMove)
      app.stage.off('pointerup', onPointerUp)
      app.stage.off('pointerupoutside', onPointerUp)
    }
  }, [app, isInitialised, lastScreenSizeRef, worldRef])
}
