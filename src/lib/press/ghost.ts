import { clamp, lerp, midpoint } from "@/lib/pose/geometry"
import { POSE, type CameraView, type Landmark } from "@/lib/pose/types"
import type { GhostPose } from "@/lib/squat/ghost"

/** Standard overhead-press overlay that follows the user's current press height. */
export function buildPressGhost(
  landmarks: Landmark[],
  view: CameraView,
): GhostPose | null {
  const shoulder =
    view === "front"
      ? midpoint(landmarks[POSE.LEFT_SHOULDER], landmarks[POSE.RIGHT_SHOULDER])
      : landmarks[POSE.LEFT_SHOULDER] ?? landmarks[POSE.RIGHT_SHOULDER]
  const wrist =
    view === "front"
      ? midpoint(landmarks[POSE.LEFT_WRIST], landmarks[POSE.RIGHT_WRIST])
      : landmarks[POSE.LEFT_WRIST] ?? landmarks[POSE.RIGHT_WRIST]
  const heightPress =
    shoulder && wrist ? clamp((shoulder.y - wrist.y + 0.02) / 0.22, 0, 1) : 0
  const press = heightPress
  if (view === "front") return buildFrontGhost(landmarks, press)
  return buildSideGhost(landmarks, press)
}

function buildFrontGhost(landmarks: Landmark[], press: number): GhostPose | null {
  const needed = [
    POSE.LEFT_SHOULDER,
    POSE.RIGHT_SHOULDER,
    POSE.LEFT_HIP,
    POSE.RIGHT_HIP,
    POSE.LEFT_ANKLE,
    POSE.RIGHT_ANKLE,
  ]
  if (needed.some((index) => !landmarks[index])) return null

  const leftShoulder = landmarks[POSE.LEFT_SHOULDER]
  const rightShoulder = landmarks[POSE.RIGHT_SHOULDER]
  const shoulderMid = midpoint(leftShoulder, rightShoulder)
  const wristY = lerp(leftShoulder.y + 0.02, leftShoulder.y - 0.2, press)
  const elbowY = lerp(leftShoulder.y + 0.12, leftShoulder.y - 0.1, press)

  return {
    joints: {
      [POSE.NOSE]: landmarks[POSE.NOSE]
        ? { x: shoulderMid.x, y: landmarks[POSE.NOSE].y }
        : undefined,
      [POSE.LEFT_SHOULDER]: { x: leftShoulder.x, y: leftShoulder.y },
      [POSE.RIGHT_SHOULDER]: { x: rightShoulder.x, y: rightShoulder.y },
      [POSE.LEFT_ELBOW]: { x: lerp(leftShoulder.x - 0.07, leftShoulder.x - 0.015, press), y: elbowY },
      [POSE.RIGHT_ELBOW]: { x: lerp(rightShoulder.x + 0.07, rightShoulder.x + 0.015, press), y: elbowY },
      [POSE.LEFT_WRIST]: { x: leftShoulder.x - 0.01, y: wristY },
      [POSE.RIGHT_WRIST]: { x: rightShoulder.x + 0.01, y: wristY },
      [POSE.LEFT_HIP]: { x: landmarks[POSE.LEFT_HIP].x, y: landmarks[POSE.LEFT_HIP].y },
      [POSE.RIGHT_HIP]: { x: landmarks[POSE.RIGHT_HIP].x, y: landmarks[POSE.RIGHT_HIP].y },
      [POSE.LEFT_KNEE]: landmarks[POSE.LEFT_KNEE]
        ? { x: landmarks[POSE.LEFT_KNEE].x, y: landmarks[POSE.LEFT_KNEE].y }
        : undefined,
      [POSE.RIGHT_KNEE]: landmarks[POSE.RIGHT_KNEE]
        ? { x: landmarks[POSE.RIGHT_KNEE].x, y: landmarks[POSE.RIGHT_KNEE].y }
        : undefined,
      [POSE.LEFT_ANKLE]: { x: landmarks[POSE.LEFT_ANKLE].x, y: landmarks[POSE.LEFT_ANKLE].y },
      [POSE.RIGHT_ANKLE]: { x: landmarks[POSE.RIGHT_ANKLE].x, y: landmarks[POSE.RIGHT_ANKLE].y },
    },
  }
}

function buildSideGhost(landmarks: Landmark[], press: number): GhostPose | null {
  const leftVis =
    (landmarks[POSE.LEFT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_ELBOW]?.visibility ?? 0)
  const rightVis =
    (landmarks[POSE.RIGHT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_ELBOW]?.visibility ?? 0)
  const left = leftVis >= rightVis
  const shoulder = landmarks[left ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]
  const hip = landmarks[left ? POSE.LEFT_HIP : POSE.RIGHT_HIP]
  if (!shoulder || !hip) return null

  const wristY = lerp(shoulder.y + 0.02, shoulder.y - 0.2, press)
  const elbowY = lerp(shoulder.y + 0.12, shoulder.y - 0.1, press)
  const ankle = landmarks[left ? POSE.LEFT_ANKLE : POSE.RIGHT_ANKLE]
  const knee = landmarks[left ? POSE.LEFT_KNEE : POSE.RIGHT_KNEE]
  const joints: GhostPose["joints"] = {
    [left ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]: { x: shoulder.x, y: shoulder.y },
    [left ? POSE.LEFT_ELBOW : POSE.RIGHT_ELBOW]: { x: shoulder.x + 0.015, y: elbowY },
    [left ? POSE.LEFT_WRIST : POSE.RIGHT_WRIST]: { x: shoulder.x, y: wristY },
    [left ? POSE.LEFT_HIP : POSE.RIGHT_HIP]: { x: hip.x, y: hip.y },
  }
  // The illustrated ghost is placed from the ankles, so the side press overlay needs them.
  if (ankle) {
    joints[left ? POSE.LEFT_ANKLE : POSE.RIGHT_ANKLE] = { x: ankle.x, y: ankle.y }
  }
  if (knee) {
    joints[left ? POSE.LEFT_KNEE : POSE.RIGHT_KNEE] = { x: knee.x, y: knee.y }
  }
  const heel = landmarks[left ? POSE.LEFT_HEEL : POSE.RIGHT_HEEL]
  const foot = landmarks[left ? POSE.LEFT_FOOT : POSE.RIGHT_FOOT]
  if (heel) joints[left ? POSE.LEFT_HEEL : POSE.RIGHT_HEEL] = { x: heel.x, y: heel.y }
  if (foot) joints[left ? POSE.LEFT_FOOT : POSE.RIGHT_FOOT] = { x: foot.x, y: foot.y }
  if (landmarks[POSE.NOSE]) {
    joints[POSE.NOSE] = { x: shoulder.x + 0.03, y: shoulder.y - 0.1 }
  }
  return { joints }
}
