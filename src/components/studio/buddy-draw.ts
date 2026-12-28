import { POSE, type Landmark, type Point } from "@/lib/pose/types"
import type { CueTone } from "@/lib/squat/analyze"
import type { GhostPose } from "@/lib/squat/ghost"

export type BuddyJoints = {
  nose: Point | null
  leftShoulder: Point | null
  rightShoulder: Point | null
  leftElbow: Point | null
  rightElbow: Point | null
  leftWrist: Point | null
  rightWrist: Point | null
  leftHip: Point | null
  rightHip: Point | null
  leftKnee: Point | null
  rightKnee: Point | null
  leftAnkle: Point | null
  rightAnkle: Point | null
  leftHeel: Point | null
  rightHeel: Point | null
  leftFoot: Point | null
  rightFoot: Point | null
}

type BuddyStyle = {
  variant: "live" | "ghost"
  tone: CueTone
  opacity: number
  outlineOnly?: boolean
}

const INK = "#071428"

function visiblePoint(
  landmarks: Landmark[],
  index: number,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): Point | null {
  const point = landmarks[index]
  if (!point || point.visibility < 0.35) return null
  return { x: mapX(point.x), y: mapY(point.y) }
}

function ghostPoint(
  joints: GhostPose["joints"],
  index: number,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): Point | null {
  const point = joints[index]
  if (!point) return null
  return { x: mapX(point.x), y: mapY(point.y) }
}

export function jointsFromLandmarks(
  landmarks: Landmark[],
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): BuddyJoints {
  return {
    nose: visiblePoint(landmarks, POSE.NOSE, mapX, mapY),
    leftShoulder: visiblePoint(landmarks, POSE.LEFT_SHOULDER, mapX, mapY),
    rightShoulder: visiblePoint(landmarks, POSE.RIGHT_SHOULDER, mapX, mapY),
    leftElbow: visiblePoint(landmarks, POSE.LEFT_ELBOW, mapX, mapY),
    rightElbow: visiblePoint(landmarks, POSE.RIGHT_ELBOW, mapX, mapY),
    leftWrist: visiblePoint(landmarks, POSE.LEFT_WRIST, mapX, mapY),
    rightWrist: visiblePoint(landmarks, POSE.RIGHT_WRIST, mapX, mapY),
    leftHip: visiblePoint(landmarks, POSE.LEFT_HIP, mapX, mapY),
    rightHip: visiblePoint(landmarks, POSE.RIGHT_HIP, mapX, mapY),
    leftKnee: visiblePoint(landmarks, POSE.LEFT_KNEE, mapX, mapY),
    rightKnee: visiblePoint(landmarks, POSE.RIGHT_KNEE, mapX, mapY),
    leftAnkle: visiblePoint(landmarks, POSE.LEFT_ANKLE, mapX, mapY),
    rightAnkle: visiblePoint(landmarks, POSE.RIGHT_ANKLE, mapX, mapY),
    leftHeel: visiblePoint(landmarks, POSE.LEFT_HEEL, mapX, mapY),
    rightHeel: visiblePoint(landmarks, POSE.RIGHT_HEEL, mapX, mapY),
    leftFoot: visiblePoint(landmarks, POSE.LEFT_FOOT, mapX, mapY),
    rightFoot: visiblePoint(landmarks, POSE.RIGHT_FOOT, mapX, mapY),
  }
}

export function jointsFromGhost(
  ghost: GhostPose,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
): BuddyJoints {
  return {
    nose: ghostPoint(ghost.joints, POSE.NOSE, mapX, mapY),
    leftShoulder: ghostPoint(ghost.joints, POSE.LEFT_SHOULDER, mapX, mapY),
    rightShoulder: ghostPoint(ghost.joints, POSE.RIGHT_SHOULDER, mapX, mapY),
    leftElbow: ghostPoint(ghost.joints, POSE.LEFT_ELBOW, mapX, mapY),
    rightElbow: ghostPoint(ghost.joints, POSE.RIGHT_ELBOW, mapX, mapY),
    leftWrist: ghostPoint(ghost.joints, POSE.LEFT_WRIST, mapX, mapY),
    rightWrist: ghostPoint(ghost.joints, POSE.RIGHT_WRIST, mapX, mapY),
    leftHip: ghostPoint(ghost.joints, POSE.LEFT_HIP, mapX, mapY),
    rightHip: ghostPoint(ghost.joints, POSE.RIGHT_HIP, mapX, mapY),
    leftKnee: ghostPoint(ghost.joints, POSE.LEFT_KNEE, mapX, mapY),
    rightKnee: ghostPoint(ghost.joints, POSE.RIGHT_KNEE, mapX, mapY),
    leftAnkle: ghostPoint(ghost.joints, POSE.LEFT_ANKLE, mapX, mapY),
    rightAnkle: ghostPoint(ghost.joints, POSE.RIGHT_ANKLE, mapX, mapY),
    leftHeel: ghostPoint(ghost.joints, POSE.LEFT_HEEL, mapX, mapY),
    rightHeel: ghostPoint(ghost.joints, POSE.RIGHT_HEEL, mapX, mapY),
    leftFoot: ghostPoint(ghost.joints, POSE.LEFT_FOOT, mapX, mapY),
    rightFoot: ghostPoint(ghost.joints, POSE.RIGHT_FOOT, mapX, mapY),
  }
}

function midpoint(a: Point | null, b: Point | null): Point | null {
  if (a && b) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  return a ?? b
}

function pickSide(joints: BuddyJoints): "left" | "right" | "both" {
  const leftCount = [
    joints.leftShoulder,
    joints.leftHip,
    joints.leftKnee,
    joints.leftAnkle,
    joints.leftElbow,
  ].filter(Boolean).length
  const rightCount = [
    joints.rightShoulder,
    joints.rightHip,
    joints.rightKnee,
    joints.rightAnkle,
    joints.rightElbow,
  ].filter(Boolean).length
  const shoulderWidth =
    joints.leftShoulder && joints.rightShoulder
      ? distance(joints.leftShoulder, joints.rightShoulder)
      : 0
  if (shoulderWidth >= 18 && leftCount >= 3 && rightCount >= 3) return "both"
  return leftCount >= rightCount ? "left" : "right"
}

function sidePoint(
  joints: BuddyJoints,
  side: "left" | "right",
  part: "Shoulder" | "Elbow" | "Wrist" | "Hip" | "Knee" | "Ankle" | "Heel" | "Foot",
): Point | null {
  const key = `${side}${part}` as keyof BuddyJoints
  return joints[key]
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function toneAccent(tone: CueTone): string {
  if (tone === "error") return "#ff4d4d"
  if (tone === "warning") return "#ffe14a"
  if (tone === "good") return "#3dff8a"
  return "#3ec6ff"
}

function drawCapsule(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  radius: number,
  fill: string,
  stroke: string,
  dashed: boolean,
) {
  ctx.save()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  if (dashed) ctx.setLineDash([10, 8])
  ctx.strokeStyle = stroke
  ctx.lineWidth = radius * 2 + 6
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
  ctx.strokeStyle = fill
  ctx.lineWidth = radius * 2
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
  ctx.restore()
}

function drawJoint(
  ctx: CanvasRenderingContext2D,
  point: Point,
  radius: number,
  fill: string,
  dashed: boolean,
) {
  ctx.save()
  if (dashed) ctx.setLineDash([6, 5])
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius + 3, 0, Math.PI * 2)
  ctx.fillStyle = INK
  ctx.fill()
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.restore()
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  a: Point | null,
  b: Point | null,
  radius: number,
  fill: string,
  dashed: boolean,
) {
  if (!a || !b) return
  drawCapsule(ctx, a, b, radius, fill, INK, dashed)
}

function drawShoe(
  ctx: CanvasRenderingContext2D,
  ankle: Point | null,
  heel: Point | null,
  foot: Point | null,
  scale: number,
  fill: string,
  dashed: boolean,
) {
  const origin = ankle ?? heel ?? foot
  if (!origin) return
  const tip = foot ?? ankle ?? origin
  const back = heel ?? ankle ?? origin
  ctx.save()
  if (dashed) ctx.setLineDash([8, 6])
  ctx.translate(origin.x, origin.y)
  ctx.rotate(Math.atan2(tip.y - back.y, tip.x - back.x))
  ctx.beginPath()
  ctx.ellipse(scale * 0.12, scale * 0.08, scale * 0.58, scale * 0.26, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  scale: number,
  style: BuddyStyle,
) {
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const head = joints.nose ?? (shoulderMid
    ? { x: shoulderMid.x, y: shoulderMid.y - scale * 1.15 }
    : null)
  if (!head) return

  const tilt =
    joints.leftShoulder && joints.rightShoulder
      ? Math.atan2(
          joints.rightShoulder.y - joints.leftShoulder.y,
          joints.rightShoulder.x - joints.leftShoulder.x,
        )
      : 0
  const radius = scale * 0.92
  const ghost = style.variant === "ghost"
  const skin = style.outlineOnly
    ? "rgba(138, 220, 255, 0.02)"
    : ghost
      ? "rgba(138, 220, 255, 0.28)"
      : "#ffd7b0"
  const hair = style.outlineOnly
    ? "rgba(62, 198, 255, 0.02)"
    : ghost
      ? "rgba(62, 198, 255, 0.55)"
      : "#1b1a22"
  const band = style.outlineOnly ? "rgba(138, 220, 255, 0.02)" : ghost ? "#8adcff" : "#ffe14a"

  ctx.save()
  ctx.globalAlpha *= style.opacity
  ctx.translate(head.x, head.y - radius * 0.18)
  ctx.rotate(tilt * 0.35)
  if (ghost) ctx.setLineDash([8, 6])

  ctx.beginPath()
  ctx.moveTo(-radius * 0.15, -radius * 0.95)
  ctx.quadraticCurveTo(radius * 0.05, -radius * 1.45, radius * 0.28, -radius * 0.9)
  ctx.quadraticCurveTo(radius * 0.02, -radius * 1.15, -radius * 0.15, -radius * 0.95)
  ctx.fillStyle = hair
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = skin
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(0, -radius * 0.18, radius * 1.02, radius * 0.28, 0, Math.PI, Math.PI * 2)
  ctx.fillStyle = band
  ctx.fill()
  ctx.stroke()

  if (!ghost) {
    ctx.setLineDash([])
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.arc(-radius * 0.32, radius * 0.02, radius * 0.1, 0, Math.PI * 2)
    ctx.arc(radius * 0.32, radius * 0.02, radius * 0.1, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "#fff"
    ctx.beginPath()
    ctx.arc(-radius * 0.28, -radius * 0.02, radius * 0.035, 0, Math.PI * 2)
    ctx.arc(radius * 0.36, -radius * 0.02, radius * 0.035, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.beginPath()
    if (style.tone === "error") {
      ctx.arc(0, radius * 0.42, radius * 0.16, 0, Math.PI * 2)
    } else if (style.tone === "warning") {
      ctx.moveTo(-radius * 0.22, radius * 0.38)
      ctx.lineTo(radius * 0.22, radius * 0.38)
    } else {
      ctx.arc(0, radius * 0.22, radius * 0.28, 0.15 * Math.PI, 0.85 * Math.PI)
    }
    ctx.stroke()
  }

  ctx.restore()
}

export function drawBuddyCharacter(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  style: BuddyStyle,
) {
  const view = pickSide(joints)
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const hipMid = midpoint(joints.leftHip, joints.rightHip)
  if (!shoulderMid && !hipMid) return

  const shoulderWidth =
    joints.leftShoulder && joints.rightShoulder
      ? distance(joints.leftShoulder, joints.rightShoulder)
      : 0
  const torsoLength =
    shoulderMid && hipMid ? distance(shoulderMid, hipMid) : 90
  const scale = Math.max(
    30,
    Math.min(82, view === "both" ? Math.max(shoulderWidth * 0.55, torsoLength * 0.38) : torsoLength * 0.42),
  )
  const ghost = style.variant === "ghost"
  const dashed = ghost
  const jersey = style.outlineOnly
    ? "rgba(62, 198, 255, 0.02)"
    : ghost
      ? "rgba(62, 198, 255, 0.28)"
      : "#ff7a1a"
  const shorts = style.outlineOnly
    ? "rgba(62, 198, 255, 0.02)"
    : ghost
      ? "rgba(62, 198, 255, 0.24)"
      : "#1d4f9a"
  const skin = style.outlineOnly
    ? "rgba(138, 220, 255, 0.02)"
    : ghost
      ? "rgba(138, 220, 255, 0.34)"
      : "#ffd7b0"
  const shoe = style.outlineOnly
    ? "rgba(138, 220, 255, 0.02)"
    : ghost
      ? "rgba(138, 220, 255, 0.4)"
      : "#3dff8a"
  const accent = ghost ? "#8adcff" : toneAccent(style.tone)
  const limbBoost = ghost ? 1.18 : 1

  ctx.save()
  ctx.globalAlpha = style.opacity

  const sides: Array<"left" | "right"> = view === "both" ? ["left", "right"] : [view]
  for (const side of sides) {
    drawLimb(
      ctx,
      sidePoint(joints, side, "Hip"),
      sidePoint(joints, side, "Knee"),
      scale * 0.28 * limbBoost,
      shorts,
      dashed,
    )
    drawLimb(
      ctx,
      sidePoint(joints, side, "Knee"),
      sidePoint(joints, side, "Ankle"),
      scale * 0.24 * limbBoost,
      skin,
      dashed,
    )
    drawShoe(
      ctx,
      sidePoint(joints, side, "Ankle"),
      sidePoint(joints, side, "Heel"),
      sidePoint(joints, side, "Foot"),
      scale,
      shoe,
      dashed,
    )
  }

  const leftShoulder = joints.leftShoulder ?? joints.rightShoulder
  const rightShoulder = joints.rightShoulder ?? joints.leftShoulder
  const leftHip = joints.leftHip ?? joints.rightHip
  const rightHip = joints.rightHip ?? joints.leftHip
  if (leftShoulder && rightShoulder && leftHip && rightHip) {
    const widen = view === "both" ? 0 : scale * 0.42
    ctx.save()
    if (dashed) ctx.setLineDash([10, 8])
    ctx.beginPath()
    ctx.moveTo(leftShoulder.x - widen, leftShoulder.y)
    ctx.lineTo(rightShoulder.x + widen, rightShoulder.y)
    ctx.lineTo(rightHip.x + widen * 0.7, rightHip.y + scale * 0.18)
    ctx.lineTo(leftHip.x - widen * 0.7, leftHip.y + scale * 0.18)
    ctx.closePath()
    ctx.fillStyle = jersey
    ctx.strokeStyle = ghost ? "#8adcff" : INK
    ctx.lineWidth = ghost ? 4 : 5
    ctx.lineJoin = "round"
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    if (!ghost && hipMid && shoulderMid) {
      ctx.save()
      ctx.fillStyle = "#fff7ea"
      ctx.font = `900 ${Math.round(scale * 0.7)}px sans-serif`
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("搭", (shoulderMid.x + hipMid.x) / 2, (shoulderMid.y + hipMid.y) / 2)
      ctx.restore()
    }
  }

  for (const side of sides) {
    drawLimb(
      ctx,
      sidePoint(joints, side, "Shoulder"),
      sidePoint(joints, side, "Elbow"),
      scale * 0.22 * limbBoost,
      jersey,
      dashed,
    )
    drawLimb(
      ctx,
      sidePoint(joints, side, "Elbow"),
      sidePoint(joints, side, "Wrist"),
      scale * 0.2 * limbBoost,
      skin,
      dashed,
    )
    const wrist = sidePoint(joints, side, "Wrist")
    if (wrist) drawJoint(ctx, wrist, scale * 0.2, skin, dashed)
  }

  drawHead(ctx, joints, scale, style)

  for (const side of sides) {
    const knee = sidePoint(joints, side, "Knee")
    const elbow = sidePoint(joints, side, "Elbow")
    if (knee) drawJoint(ctx, knee, scale * 0.16, accent, dashed)
    if (elbow) drawJoint(ctx, elbow, scale * 0.16, accent, dashed)
  }

  ctx.restore()
}
