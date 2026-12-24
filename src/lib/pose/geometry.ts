import type { Landmark, Point } from "./types"

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function isVisible(
  landmark: Landmark | undefined,
  threshold = 0.45,
): landmark is Landmark {
  return Boolean(
    landmark &&
      Number.isFinite(landmark.x) &&
      Number.isFinite(landmark.y) &&
      landmark.visibility >= threshold,
  )
}

/** Interior angle at vertex B, in degrees, using isotropic normalized coordinates. */
export function jointAngleDeg(a: Point, b: Point, c: Point): number {
  const bax = a.x - b.x
  const bay = a.y - b.y
  const bcx = c.x - b.x
  const bcy = c.y - b.y
  const magBA = Math.hypot(bax, bay)
  const magBC = Math.hypot(bcx, bcy)
  if (magBA < 1e-6 || magBC < 1e-6) return 180
  const cos = clamp((bax * bcx + bay * bcy) / (magBA * magBC), -1, 1)
  return (Math.acos(cos) * 180) / Math.PI
}

/** Signed lean of the vector from hip to shoulder versus screen-up, in degrees. */
export function torsoLeanDeg(hip: Point, shoulder: Point): number {
  const dx = shoulder.x - hip.x
  const dy = hip.y - shoulder.y
  return (Math.atan2(Math.abs(dx), Math.max(dy, 1e-6)) * 180) / Math.PI
}

export function mirrorLandmarks(landmarks: Landmark[]): Landmark[] {
  return landmarks.map((landmark) => ({
    ...landmark,
    x: 1 - landmark.x,
  }))
}

export function smoothLandmarks(
  previous: Landmark[] | null,
  next: Landmark[],
  alpha = 0.45,
): Landmark[] {
  if (!previous || previous.length !== next.length) {
    return next.map((landmark) => ({ ...landmark }))
  }
  return next.map((landmark, index) => {
    const prior = previous[index]
    return {
      x: lerp(prior.x, landmark.x, alpha),
      y: lerp(prior.y, landmark.y, alpha),
      z: lerp(prior.z, landmark.z, alpha),
      visibility: landmark.visibility,
    }
  })
}
