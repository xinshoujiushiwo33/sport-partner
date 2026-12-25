import { lerp } from "@/lib/pose/geometry"
import { POSE, type CameraView, type Landmark } from "@/lib/pose/types"

function landmark(x: number, y: number, visibility = 0.98): Landmark {
  return { x, y, z: 0, visibility }
}

function blankPose(): Landmark[] {
  return Array.from({ length: 33 }, () => landmark(0.5, 0.5, 0.1))
}

/** Synthetic overhead-press cycle used in demo mode. */
export function demoPressLandmarks(
  timeMs: number,
  view: CameraView,
  fault: boolean,
): Landmark[] {
  const standMs = 2200
  const cycle = timeMs < standMs ? 0 : ((timeMs - standMs) / 3600) % 1
  const press =
    cycle < 0.2
      ? 0
      : cycle < 0.45
        ? (cycle - 0.2) / 0.25
        : cycle < 0.6
          ? 1
          : cycle < 0.85
            ? 1 - (cycle - 0.6) / 0.25
            : 0
  const pose = blankPose()
  const rightPress = fault ? press * 0.55 : press
  const leanBack = fault ? press * 0.055 : 0
  const pathDrift = fault ? press * 0.09 : 0

  if (view === "front") {
    pose[POSE.NOSE] = landmark(0.5, 0.16)
    pose[POSE.LEFT_SHOULDER] = landmark(0.4, 0.28)
    pose[POSE.RIGHT_SHOULDER] = landmark(0.6, 0.28)
    pose[POSE.LEFT_ELBOW] = landmark(lerp(0.34, 0.39, press), lerp(0.4, 0.15, press))
    pose[POSE.RIGHT_ELBOW] = landmark(
      lerp(0.66, 0.61, rightPress) + (fault ? 0.06 : 0),
      lerp(0.4, 0.15, rightPress),
    )
    pose[POSE.LEFT_WRIST] = landmark(lerp(0.42, 0.4, press), lerp(0.3, 0.07, press))
    pose[POSE.RIGHT_WRIST] = landmark(lerp(0.58, 0.6, rightPress), lerp(0.3, 0.07, rightPress))
    pose[POSE.LEFT_HIP] = landmark(0.44, 0.52)
    pose[POSE.RIGHT_HIP] = landmark(0.56, 0.52)
    pose[POSE.LEFT_KNEE] = landmark(0.43, 0.7)
    pose[POSE.RIGHT_KNEE] = landmark(0.57, 0.7)
    pose[POSE.LEFT_ANKLE] = landmark(0.42, 0.88)
    pose[POSE.RIGHT_ANKLE] = landmark(0.58, 0.88)
    pose[POSE.LEFT_HEEL] = landmark(0.42, 0.9)
    pose[POSE.RIGHT_HEEL] = landmark(0.58, 0.9)
    pose[POSE.LEFT_FOOT] = landmark(0.41, 0.905)
    pose[POSE.RIGHT_FOOT] = landmark(0.59, 0.905)
    return pose
  }

  pose[POSE.NOSE] = landmark(0.56, 0.16)
  pose[POSE.LEFT_SHOULDER] = landmark(0.5 - leanBack, 0.28)
  pose[POSE.RIGHT_SHOULDER] = landmark(0.51 - leanBack, 0.28)
  pose[POSE.LEFT_ELBOW] = landmark(lerp(0.56, 0.51, press), lerp(0.4, 0.15, press))
  pose[POSE.RIGHT_ELBOW] = landmark(lerp(0.57, 0.52, press), lerp(0.4, 0.15, press))
  pose[POSE.LEFT_WRIST] = landmark(lerp(0.53, 0.5, press) + pathDrift, lerp(0.3, 0.07, press))
  pose[POSE.RIGHT_WRIST] = landmark(lerp(0.54, 0.51, press) + pathDrift, lerp(0.3, 0.07, press))
  pose[POSE.LEFT_HIP] = landmark(0.5, 0.52)
  pose[POSE.RIGHT_HIP] = landmark(0.51, 0.52)
  pose[POSE.LEFT_KNEE] = landmark(0.51, 0.7)
  pose[POSE.RIGHT_KNEE] = landmark(0.52, 0.7)
  pose[POSE.LEFT_ANKLE] = landmark(0.5, 0.88)
  pose[POSE.RIGHT_ANKLE] = landmark(0.51, 0.88)
  pose[POSE.LEFT_HEEL] = landmark(0.49, 0.9)
  pose[POSE.RIGHT_HEEL] = landmark(0.5, 0.9)
  pose[POSE.LEFT_FOOT] = landmark(0.55, 0.905)
  pose[POSE.RIGHT_FOOT] = landmark(0.56, 0.905)
  return pose
}
