import { POSE, type CameraView, type Landmark } from "@/lib/pose/types"

function landmark(x: number, y: number, visibility = 0.98): Landmark {
  return { x, y, z: 0, visibility }
}

function blankPose(): Landmark[] {
  return Array.from({ length: 33 }, () => landmark(0.5, 0.5, 0.1))
}

/** Synthetic squat cycle used when the camera is unavailable or the user opens demo mode. */
export function demoSquatLandmarks(
  timeMs: number,
  view: CameraView,
  fault: boolean,
): Landmark[] {
  const standMs = 2200
  const cycle = timeMs < standMs ? 0 : ((timeMs - standMs) / 2800) % 1
  const depth = cycle < 0.5 ? cycle / 0.5 : 1 - (cycle - 0.5) / 0.5
  const pose = blankPose()
  const kneeCave = fault ? depth * 0.045 : 0
  const heelLift = fault && depth > 0.7 ? 0.02 : 0

  if (view === "front") {
    const hipY = 0.48 + depth * 0.22
    const kneeY = 0.66 + depth * 0.04
    pose[POSE.NOSE] = landmark(0.5, 0.16 + depth * 0.08)
    pose[POSE.LEFT_SHOULDER] = landmark(0.4, 0.26 + depth * 0.09)
    pose[POSE.RIGHT_SHOULDER] = landmark(0.6, 0.26 + depth * 0.09)
    pose[POSE.LEFT_ELBOW] = landmark(0.34, 0.38 + depth * 0.08)
    pose[POSE.RIGHT_ELBOW] = landmark(0.66, 0.38 + depth * 0.08)
    pose[POSE.LEFT_WRIST] = landmark(0.36, 0.48 + depth * 0.06)
    pose[POSE.RIGHT_WRIST] = landmark(0.64, 0.48 + depth * 0.06)
    pose[POSE.LEFT_HIP] = landmark(0.44, hipY)
    pose[POSE.RIGHT_HIP] = landmark(0.56, hipY)
    pose[POSE.LEFT_KNEE] = landmark(0.42 + kneeCave, kneeY)
    pose[POSE.RIGHT_KNEE] = landmark(0.58 - kneeCave, kneeY)
    pose[POSE.LEFT_ANKLE] = landmark(0.41, 0.86)
    pose[POSE.RIGHT_ANKLE] = landmark(0.59, 0.86)
    pose[POSE.LEFT_HEEL] = landmark(0.41, 0.885 - heelLift)
    pose[POSE.RIGHT_HEEL] = landmark(0.59, 0.885 - heelLift)
    pose[POSE.LEFT_FOOT] = landmark(0.4, 0.888)
    pose[POSE.RIGHT_FOOT] = landmark(0.6, 0.888)
    return pose
  }

  const hipY = 0.48 + depth * 0.22
  pose[POSE.NOSE] = landmark(0.52, 0.16 + depth * 0.1)
  pose[POSE.LEFT_SHOULDER] = landmark(0.5, 0.26 + depth * 0.1)
  pose[POSE.RIGHT_SHOULDER] = landmark(0.51, 0.26 + depth * 0.1)
  pose[POSE.LEFT_HIP] = landmark(0.5 - depth * 0.04, hipY)
  pose[POSE.RIGHT_HIP] = landmark(0.51 - depth * 0.04, hipY)
  pose[POSE.LEFT_KNEE] = landmark(0.505 + depth * 0.035, 0.67 + depth * 0.03)
  pose[POSE.RIGHT_KNEE] = landmark(0.515 + depth * 0.035, 0.67 + depth * 0.03)
  pose[POSE.LEFT_ANKLE] = landmark(0.5, 0.86)
  pose[POSE.RIGHT_ANKLE] = landmark(0.51, 0.86)
  pose[POSE.LEFT_HEEL] = landmark(0.49, 0.885 - heelLift)
  pose[POSE.RIGHT_HEEL] = landmark(0.5, 0.885 - heelLift)
  pose[POSE.LEFT_FOOT] = landmark(0.545, 0.888)
  pose[POSE.RIGHT_FOOT] = landmark(0.555, 0.888)
  pose[POSE.LEFT_ELBOW] = landmark(0.5, 0.4)
  pose[POSE.RIGHT_ELBOW] = landmark(0.52, 0.4)
  pose[POSE.LEFT_WRIST] = landmark(0.56, 0.46)
  pose[POSE.RIGHT_WRIST] = landmark(0.58, 0.46)
  return pose
}
