import { GROUND_HALF_SIZE } from './world'

export type Point = { x: number; y: number }

export type Lake = {
  kind: 'lake'
  x: number
  y: number
  radius: number
}

export type River = {
  kind: 'river'
  width: number
  points: Point[]
}

export type Terrain = {
  lakes: Lake[]
  rivers: River[]
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

const randomInRange = (random: () => number, min: number, max: number) =>
  min + random() * (max - min)

const distSq = (ax: number, ay: number, bx: number, by: number) => {
  const dx = ax - bx
  const dy = ay - by
  return dx * dx + dy * dy
}

const pointToSegmentDistSq = (
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
) => {
  const abx = bx - ax
  const aby = by - ay
  const apx = px - ax
  const apy = py - ay
  const abLenSq = abx * abx + aby * aby
  if (abLenSq <= 0) return distSq(px, py, ax, ay)

  const t = clamp((apx * abx + apy * aby) / abLenSq, 0, 1)
  const cx = ax + abx * t
  const cy = ay + aby * t
  return distSq(px, py, cx, cy)
}

export const generateTerrain = (
  random: () => number = Math.random,
): Terrain => {
  const lakes: Lake[] = []
  const rivers: River[] = []

  const minFromCenter = 520
  const maxTries = 1000

  const pickLake = (): Lake => {
    const radius = randomInRange(random, 180, 420)
    const margin = radius + 40
    const x = randomInRange(
      random,
      -GROUND_HALF_SIZE + margin,
      GROUND_HALF_SIZE - margin,
    )
    const y = randomInRange(
      random,
      -GROUND_HALF_SIZE + margin,
      GROUND_HALF_SIZE - margin,
    )
    return { kind: 'lake', x, y, radius }
  }

  for (let i = 0; i < 3; i++) {
    for (let tries = 0; tries < maxTries; tries++) {
      const lake = pickLake()
      if (distSq(lake.x, lake.y, 0, 0) < (minFromCenter + lake.radius) ** 2)
        continue
      const overlaps = lakes.some(
        (other) =>
          distSq(lake.x, lake.y, other.x, other.y) <
          (lake.radius + other.radius + 140) ** 2,
      )
      if (overlaps) continue
      lakes.push(lake)
      break
    }
  }

  const pickRiver = (): River => {
    const width = randomInRange(random, 90, 160)
    const pointCount = 7
    const margin = 300

    const start: Point = {
      x: randomInRange(
        random,
        -GROUND_HALF_SIZE + margin,
        GROUND_HALF_SIZE - margin,
      ),
      y: randomInRange(
        random,
        -GROUND_HALF_SIZE + margin,
        GROUND_HALF_SIZE - margin,
      ),
    }

    const points: Point[] = [start]
    let angle = randomInRange(random, -Math.PI, Math.PI)
    let step = randomInRange(random, 520, 780)

    for (let i = 1; i < pointCount; i++) {
      angle += randomInRange(random, -0.6, 0.6)
      step *= randomInRange(random, 0.85, 1.05)

      const prev = points[points.length - 1]
      if (!prev) break
      const next: Point = {
        x: clamp(
          prev.x + Math.cos(angle) * step,
          -GROUND_HALF_SIZE + margin,
          GROUND_HALF_SIZE - margin,
        ),
        y: clamp(
          prev.y + Math.sin(angle) * step,
          -GROUND_HALF_SIZE + margin,
          GROUND_HALF_SIZE - margin,
        ),
      }
      points.push(next)
    }

    return { kind: 'river', width, points }
  }

  for (let i = 0; i < 2; i++) {
    for (let tries = 0; tries < maxTries; tries++) {
      const river = pickRiver()
      const tooCloseToCenter = (() => {
        if (
          river.points.some((p) => distSq(p.x, p.y, 0, 0) < minFromCenter ** 2)
        )
          return true

        for (let i = 0; i < river.points.length - 1; i++) {
          const a = river.points[i]
          const b = river.points[i + 1]
          if (!a || !b) continue
          if (
            pointToSegmentDistSq(0, 0, a.x, a.y, b.x, b.y) <
            minFromCenter ** 2
          )
            return true
        }

        return false
      })()
      if (tooCloseToCenter) continue
      rivers.push(river)
      break
    }
  }

  return { lakes, rivers }
}

export const isPointInWater = (terrain: Terrain, x: number, y: number) => {
  for (const lake of terrain.lakes) {
    if (distSq(x, y, lake.x, lake.y) <= lake.radius * lake.radius) return true
  }

  for (const river of terrain.rivers) {
    const halfWidthSq = (river.width / 2) * (river.width / 2)
    const points = river.points
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i]
      const b = points[i + 1]
      if (!a || !b) continue
      if (pointToSegmentDistSq(x, y, a.x, a.y, b.x, b.y) <= halfWidthSq)
        return true
    }
  }

  return false
}
