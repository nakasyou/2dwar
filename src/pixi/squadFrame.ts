import type { Squad } from '../stores/slices/squadsSlice'
import type { Unit } from '../stores/slices/unitsSlice'

export type Rect = { x: number; y: number; width: number; height: number }

export type SquadFrame = {
  frameRect: Rect
  labelRect: Rect
}

const DEFAULT_RADIUS = 16
const FRAME_PADDING = 14
const LABEL_HEIGHT = 16

const clampRect = (rect: Rect): Rect => ({
  x: rect.x,
  y: rect.y,
  width: Math.max(0, rect.width),
  height: Math.max(0, rect.height),
})

export const isPointInRect = (rect: Rect, x: number, y: number) =>
  x >= rect.x &&
  x <= rect.x + rect.width &&
  y >= rect.y &&
  y <= rect.y + rect.height

export const computeSquadFrame = (squad: Squad, units: Unit[]): SquadFrame => {
  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY

  for (const unit of units) {
    if (unit.squadId !== squad.id) continue
    minX = Math.min(minX, unit.x)
    minY = Math.min(minY, unit.y)
    maxX = Math.max(maxX, unit.x)
    maxY = Math.max(maxY, unit.y)
  }

  const hasMembers = Number.isFinite(minX)
  const baseRect: Rect = hasMembers
    ? {
        x: minX - FRAME_PADDING,
        y: minY - FRAME_PADDING,
        width: maxX - minX + FRAME_PADDING * 2,
        height: maxY - minY + FRAME_PADDING * 2,
      }
    : {
        x: squad.x - DEFAULT_RADIUS,
        y: squad.y - DEFAULT_RADIUS,
        width: DEFAULT_RADIUS * 2,
        height: DEFAULT_RADIUS * 2,
      }

  const idText = String(squad.id)
  const labelWidth = Math.max(22, 10 + idText.length * 8)
  const labelRect: Rect = {
    x: baseRect.x + baseRect.width / 2 - labelWidth / 2,
    y: baseRect.y - LABEL_HEIGHT - 4,
    width: labelWidth,
    height: LABEL_HEIGHT,
  }

  return {
    frameRect: clampRect(baseRect),
    labelRect: clampRect(labelRect),
  }
}
