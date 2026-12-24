import { clamp, lerp, midpoint } from "@/lib/pose/geometry"
import { POSE, type CameraView, type Landmark, type Point } from "@/lib/pose/types"

export type GhostPose = {
  joints: Partial<Record<number, Point>>
}

function standingKneeTarget(): number {
  return 168
}

/**
 * Build a proportional standard squat overlay from the user's current joints.
 * Depth follows the user's knee flexion so the ghost stays in phase, while
 * knees, heels, and torso stay on the coaching template.
 */
export function buildStandardGhost(
  landmarks: Landmark[],
  view: CameraView,
  kneeAngle: number,
): GhostPose | null {
  const depth = clamp((standingKneeTarget() - kneeAngle) / 78, 0, 1)
  if (view === "front") return buildFrontGhost(landmarks, depth)
  return buildSideGhost(landmarks, depth)
}

function buildFrontGhost(landmarks: Landmark[], depth: number): GhostPose | null {
  const needed = [
    POSE.LEFT_SHOULDER,
    POSE.RIGHT_SHOULDER,
    POSE.LEFT_HIP,
    POSE.RIGHT_HIP,
    POSE.LEFT_KNEE,
    POSE.RIGHT_KNEE,
    POSE.LEFT_ANKLE,
    POSE.RIGHT_ANKLE,
  ]
  if (needed.some((index) => !landmarks[index])) return null

  const leftAnkle = landmarks[POSE.LEFT_ANKLE]
  const rightAnkle = landmarks[POSE.RIGHT_ANKLE]
  const leftShoulder = landmarks[POSE.LEFT_SHOULDER]
  const rightShoulder = landmarks[POSE.RIGHT_SHOULDER]
  const hipMid = midpoint(landmarks[POSE.LEFT_HIP], landmarks[POSE.RIGHT_HIP])
  const ankleMid = midpoint(leftAnkle, rightAnkle)
  const shoulderMid = midpoint(leftShoulder, rightShoulder)
  const hipDrop = (ankleMid.y - hipMid.y) * 0.08 + depth * (ankleMid.y - hipMid.y) * 0.42
  const targetHipY = hipMid.y + hipDrop
  const shoulderDrop = hipDrop * 0.72

  const joints: GhostPose["joints"] = {
    [POSE.LEFT_ANKLE]: { x: leftAnkle.x, y: leftAnkle.y },
    [POSE.RIGHT_ANKLE]: { x: rightAnkle.x, y: rightAnkle.y },
    [POSE.LEFT_HEEL]: landmarks[POSE.LEFT_HEEL]
      ? { x: landmarks[POSE.LEFT_HEEL].x, y: leftAnkle.y + 0.01 }
      : undefined,
    [POSE.RIGHT_HEEL]: landmarks[POSE.RIGHT_HEEL]
      ? { x: landmarks[POSE.RIGHT_HEEL].x, y: rightAnkle.y + 0.01 }
      : undefined,
    [POSE.LEFT_FOOT]: landmarks[POSE.LEFT_FOOT]
      ? { x: landmarks[POSE.LEFT_FOOT].x, y: landmarks[POSE.LEFT_FOOT].y }
      : undefined,
    [POSE.RIGHT_FOOT]: landmarks[POSE.RIGHT_FOOT]
      ? { x: landmarks[POSE.RIGHT_FOOT].x, y: landmarks[POSE.RIGHT_FOOT].y }
      : undefined,
    [POSE.LEFT_KNEE]: {
      x: lerp(leftAnkle.x, landmarks[POSE.LEFT_HIP].x, 0.18),
      y: lerp(leftAnkle.y, targetHipY, 0.48),
    },
    [POSE.RIGHT_KNEE]: {
      x: lerp(rightAnkle.x, landmarks[POSE.RIGHT_HIP].x, 0.18),
      y: lerp(rightAnkle.y, targetHipY, 0.48),
    },
    [POSE.LEFT_HIP]: {
      x: lerp(landmarks[POSE.LEFT_HIP].x, hipMid.x, 0.08),
      y: targetHipY,
    },
    [POSE.RIGHT_HIP]: {
      x: lerp(landmarks[POSE.RIGHT_HIP].x, hipMid.x, 0.08),
      y: targetHipY,
    },
    [POSE.LEFT_SHOULDER]: {
      x: leftShoulder.x,
      y: leftShoulder.y + shoulderDrop,
    },
    [POSE.RIGHT_SHOULDER]: {
      x: rightShoulder.x,
      y: rightShoulder.y + shoulderDrop,
    },
    [POSE.NOSE]: landmarks[POSE.NOSE]
      ? { x: shoulderMid.x, y: landmarks[POSE.NOSE].y + shoulderDrop }
      : undefined,
  }
  return { joints }
}

function buildSideGhost(landmarks: Landmark[], depth: number): GhostPose | null {
  const leftVis =
    (landmarks[POSE.LEFT_HIP]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_KNEE]?.visibility ?? 0)
  const rightVis =
    (landmarks[POSE.RIGHT_HIP]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_KNEE]?.visibility ?? 0)
  const left = leftVis >= rightVis
  const shoulder = landmarks[left ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]
  const hip = landmarks[left ? POSE.LEFT_HIP : POSE.RIGHT_HIP]
  const knee = landmarks[left ? POSE.LEFT_KNEE : POSE.RIGHT_KNEE]
  const ankle = landmarks[left ? POSE.LEFT_ANKLE : POSE.RIGHT_ANKLE]
  if (!shoulder || !hip || !knee || !ankle) return null

  const facing = shoulder.x >= hip.x ? 1 : -1
  const hipDrop = depth * Math.max(ankle.y - hip.y, 0.12) * 0.55
  const targetHip = {
    x: hip.x - facing * depth * 0.035,
    y: hip.y + hipDrop,
  }
  const targetKnee = {
    x: ankle.x + facing * (0.018 + depth * 0.03),
    y: lerp(ankle.y, targetHip.y, 0.5),
  }
  const targetShoulder = {
    x: targetHip.x + facing * 0.03,
    y: shoulder.y + hipDrop * 0.78,
  }

  const joints: GhostPose["joints"] = {
    [left ? POSE.LEFT_ANKLE : POSE.RIGHT_ANKLE]: { x: ankle.x, y: ankle.y },
    [left ? POSE.LEFT_KNEE : POSE.RIGHT_KNEE]: targetKnee,
    [left ? POSE.LEFT_HIP : POSE.RIGHT_HIP]: targetHip,
    [left ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]: targetShoulder,
  }
  if (landmarks[POSE.NOSE]) {
    joints[POSE.NOSE] = {
      x: targetShoulder.x + facing * 0.02,
      y: targetShoulder.y - 0.06,
    }
  }
  return { joints }
}
