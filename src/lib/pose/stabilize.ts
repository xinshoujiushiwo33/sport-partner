import { clamp } from "./geometry"
import type { Landmark } from "./types"

class LowPass {
  private value: number | null = null

  filter(next: number, alpha: number): number {
    this.value = this.value === null ? next : alpha * next + (1 - alpha) * this.value
    return this.value
  }

  reset() {
    this.value = null
  }
}

function smoothingAlpha(cutoff: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * cutoff)
  return 1 / (1 + tau / dt)
}

class OneEuroFilter {
  private readonly x = new LowPass()
  private readonly dx = new LowPass()
  private lastTime: number | null = null
  private lastValue: number | null = null

  constructor(
    private readonly minCutoff = 1.15,
    private readonly beta = 0.018,
    private readonly dCutoff = 1,
  ) {}

  filter(value: number, timeMs: number): number {
    const dt =
      this.lastTime === null ? 1 / 30 : clamp((timeMs - this.lastTime) / 1000, 1 / 120, 0.12)
    this.lastTime = timeMs
    const previous = this.lastValue ?? value
    this.lastValue = value
    const derivative = this.dx.filter((value - previous) / dt, smoothingAlpha(this.dCutoff, dt))
    const cutoff = this.minCutoff + this.beta * Math.abs(derivative)
    return this.x.filter(value, smoothingAlpha(cutoff, dt))
  }

  reset() {
    this.x.reset()
    this.dx.reset()
    this.lastTime = null
    this.lastValue = null
  }
}

type JointFilters = {
  x: OneEuroFilter
  y: OneEuroFilter
  z: OneEuroFilter
}

export type TrackingQuality = "lost" | "holding" | "unstable" | "stable"

const HOLD_MS = 420
const JUMP_LIMIT = 0.16

/**
 * Temporal stabilizer for live pose landmarks.
 * One Euro filters reduce jitter, short dropouts keep the last pose,
 * and sudden joint jumps are ignored unless visibility stays high.
 */
export class PoseStabilizer {
  private filters: JointFilters[] = []
  private lastPose: Landmark[] | null = null
  private lastSeenAt = 0
  private unstableFrames = 0

  reset() {
    this.filters = []
    this.lastPose = null
    this.lastSeenAt = 0
    this.unstableFrames = 0
  }

  update(
    next: Landmark[] | null,
    timeMs: number,
  ): { landmarks: Landmark[] | null; quality: TrackingQuality } {
    if (!next || next.length < 33) {
      if (this.lastPose && timeMs - this.lastSeenAt <= HOLD_MS) {
        return { landmarks: this.lastPose, quality: "holding" }
      }
      this.lastPose = null
      return { landmarks: null, quality: "lost" }
    }

    if (this.filters.length !== next.length) {
      this.filters = next.map(() => ({
        x: new OneEuroFilter(),
        y: new OneEuroFilter(),
        z: new OneEuroFilter(),
      }))
    }

    let jumped = 0
    const stabilized = next.map((landmark, index) => {
      const previous = this.lastPose?.[index]
      const filters = this.filters[index]
      let x = landmark.x
      let y = landmark.y
      let z = landmark.z
      if (previous) {
        const jump = Math.hypot(landmark.x - previous.x, landmark.y - previous.y)
        if (jump > JUMP_LIMIT && landmark.visibility < 0.72) {
          jumped += 1
          x = previous.x
          y = previous.y
          z = previous.z
        }
      }
      if (landmark.visibility < 0.28 && previous) {
        return {
          x: previous.x,
          y: previous.y,
          z: previous.z,
          visibility: landmark.visibility,
        }
      }
      return {
        x: filters.x.filter(x, timeMs),
        y: filters.y.filter(y, timeMs),
        z: filters.z.filter(z, timeMs),
        visibility: landmark.visibility,
      }
    })

    this.unstableFrames = jumped >= 3 ? this.unstableFrames + 1 : Math.max(0, this.unstableFrames - 1)
    this.lastPose = stabilized
    this.lastSeenAt = timeMs
    return {
      landmarks: stabilized,
      quality: this.unstableFrames >= 3 ? "unstable" : "stable",
    }
  }
}
