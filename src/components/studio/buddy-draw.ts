import { POSE, type Landmark, type Point } from "@/lib/pose/types"
import type { CueTone } from "@/lib/squat/analyze"
import type { GhostPose } from "@/lib/squat/ghost"

export type BuddyGender = "male" | "female"

export const BUDDY_NAMES: Record<BuddyGender, string> = {
  male: "阿冲",
  female: "小桃",
}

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
  gender?: BuddyGender
}

type BuddyPalette = {
  skin: string
  hair: string
  jersey: string
  bottoms: string
  shoe: string
  accent: string
  blush: string
  bow: string
  mark: string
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

function paletteFor(gender: BuddyGender, style: BuddyStyle): BuddyPalette {
  const ghost = style.variant === "ghost"
  if (style.outlineOnly) {
    return {
      skin: "rgba(138, 220, 255, 0.02)",
      hair: "rgba(62, 198, 255, 0.02)",
      jersey: "rgba(62, 198, 255, 0.02)",
      bottoms: "rgba(62, 198, 255, 0.02)",
      shoe: "rgba(138, 220, 255, 0.02)",
      accent: "rgba(138, 220, 255, 0.02)",
      blush: "rgba(255, 122, 160, 0.02)",
      bow: "rgba(255, 225, 74, 0.02)",
      mark: gender === "female" ? "桃" : "冲",
    }
  }
  if (ghost) {
    return {
      skin: "rgba(138, 220, 255, 0.28)",
      hair: "rgba(62, 198, 255, 0.55)",
      jersey: "rgba(62, 198, 255, 0.28)",
      bottoms: "rgba(62, 198, 255, 0.24)",
      shoe: "rgba(138, 220, 255, 0.4)",
      accent: "#8adcff",
      blush: "rgba(138, 220, 255, 0.2)",
      bow: "#8adcff",
      mark: gender === "female" ? "桃" : "冲",
    }
  }
  if (gender === "female") {
    return {
      skin: "#ffe0c8",
      hair: "#6b3a2a",
      jersey: "#ff6b9d",
      bottoms: "#5dffd2",
      shoe: "#ffe14a",
      accent: toneAccent(style.tone),
      blush: "#ff9bb3",
      bow: "#ffe14a",
      mark: "桃",
    }
  }
  return {
    skin: "#ffd7b0",
    hair: "#3a2418",
    jersey: "#ff7a1a",
    bottoms: "#1d4f9a",
    shoe: "#3dff8a",
    accent: toneAccent(style.tone),
    blush: "#ffb08a",
    bow: "#ffe14a",
    mark: "冲",
  }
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

function drawHairBack(
  ctx: CanvasRenderingContext2D,
  gender: BuddyGender,
  radius: number,
  hair: string,
  bow: string,
  view: "left" | "right" | "both",
  dashed: boolean,
) {
  ctx.save()
  if (dashed) ctx.setLineDash([8, 6])
  ctx.fillStyle = hair
  ctx.strokeStyle = INK
  ctx.lineWidth = 4
  ctx.lineJoin = "round"

  if (gender === "female") {
    const side = view === "right" ? 1 : -1
    if (view === "both") {
      for (const dir of [-1, 1]) {
        ctx.beginPath()
        ctx.ellipse(dir * radius * 1.18, radius * 0.18, radius * 0.34, radius * 0.72, dir * 0.35, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(dir * radius * 0.92, -radius * 0.42, radius * 0.16, 0, Math.PI * 2)
        ctx.fillStyle = bow
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = hair
      }
    } else {
      ctx.beginPath()
      ctx.ellipse(side * radius * 1.05, radius * 0.22, radius * 0.32, radius * 0.78, side * 0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(side * radius * 0.78, -radius * 0.38, radius * 0.16, 0, Math.PI * 2)
      ctx.fillStyle = bow
      ctx.fill()
      ctx.stroke()
    }
  } else {
    ctx.beginPath()
    ctx.moveTo(-radius * 0.18, -radius * 0.92)
    ctx.quadraticCurveTo(-radius * 0.02, -radius * 1.55, radius * 0.22, -radius * 0.95)
    ctx.quadraticCurveTo(radius * 0.42, -radius * 1.42, radius * 0.18, -radius * 0.78)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  scale: number,
  style: BuddyStyle,
  gender: BuddyGender,
  palette: BuddyPalette,
  view: "left" | "right" | "both",
) {
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const head = joints.nose ?? (shoulderMid
    ? { x: shoulderMid.x, y: shoulderMid.y - scale * 1.2 }
    : null)
  if (!head) return

  const tilt =
    joints.leftShoulder && joints.rightShoulder
      ? Math.atan2(
          joints.rightShoulder.y - joints.leftShoulder.y,
          joints.rightShoulder.x - joints.leftShoulder.x,
        )
      : 0
  const radius = scale * 1.02
  const ghost = style.variant === "ghost"

  ctx.save()
  ctx.globalAlpha *= style.opacity
  ctx.translate(head.x, head.y - radius * 0.16)
  ctx.rotate(tilt * 0.35)

  drawHairBack(ctx, gender, radius, palette.hair, palette.bow, view, ghost)

  if (ghost) ctx.setLineDash([8, 6])
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = palette.skin
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(0, -radius * 0.42, radius * 0.92, radius * 0.42, 0, Math.PI, Math.PI * 2)
  ctx.fillStyle = palette.hair
  ctx.fill()
  ctx.stroke()

  if (gender === "male") {
    ctx.beginPath()
    ctx.moveTo(-radius * 0.12, -radius * 0.78)
    ctx.quadraticCurveTo(radius * 0.08, -radius * 1.28, radius * 0.34, -radius * 0.72)
    ctx.fillStyle = palette.hair
    ctx.fill()
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.moveTo(-radius * 0.55, -radius * 0.18)
    ctx.quadraticCurveTo(-radius * 0.2, -radius * 0.72, radius * 0.08, -radius * 0.28)
    ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.42, -radius * 0.55, -radius * 0.18)
    ctx.fillStyle = palette.hair
    ctx.fill()
  }

  if (!ghost) {
    ctx.setLineDash([])
    ctx.fillStyle = palette.blush
    ctx.beginPath()
    ctx.ellipse(-radius * 0.46, radius * 0.22, radius * 0.16, radius * 0.1, 0, 0, Math.PI * 2)
    ctx.ellipse(radius * 0.46, radius * 0.22, radius * 0.16, radius * 0.1, 0, 0, Math.PI * 2)
    ctx.fill()

    const eyeY = radius * 0.02
    for (const eyeX of [-radius * 0.3, radius * 0.3]) {
      ctx.fillStyle = "#fff"
      ctx.beginPath()
      ctx.ellipse(eyeX, eyeY, radius * 0.16, radius * 0.2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.arc(eyeX + radius * 0.02, eyeY + radius * 0.03, radius * 0.09, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#fff"
      ctx.beginPath()
      ctx.arc(eyeX + radius * 0.05, eyeY - radius * 0.02, radius * 0.035, 0, Math.PI * 2)
      ctx.fill()
      if (gender === "female") {
        ctx.strokeStyle = INK
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(eyeX - radius * 0.14, eyeY - radius * 0.16)
        ctx.quadraticCurveTo(eyeX, eyeY - radius * 0.28, eyeX + radius * 0.14, eyeY - radius * 0.16)
        ctx.stroke()
      }
    }

    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.beginPath()
    if (style.tone === "error") {
      ctx.arc(0, radius * 0.46, radius * 0.14, 0, Math.PI * 2)
    } else if (style.tone === "warning") {
      ctx.moveTo(-radius * 0.2, radius * 0.42)
      ctx.lineTo(radius * 0.2, radius * 0.42)
    } else {
      ctx.arc(0, radius * 0.24, radius * 0.28, 0.18 * Math.PI, 0.82 * Math.PI)
    }
    ctx.stroke()
  }

  ctx.restore()
}

function drawBottoms(
  ctx: CanvasRenderingContext2D,
  leftHip: Point,
  rightHip: Point,
  scale: number,
  gender: BuddyGender,
  fill: string,
  ghost: boolean,
  view: "left" | "right" | "both",
) {
  const widen = view === "both" ? scale * 0.12 : scale * 0.38
  const drop = gender === "female" ? scale * 0.46 : scale * 0.5
  ctx.save()
  if (ghost) ctx.setLineDash([10, 8])
  ctx.beginPath()
  ctx.moveTo(leftHip.x - widen, leftHip.y)
  ctx.lineTo(rightHip.x + widen, rightHip.y)
  if (gender === "female") {
    ctx.lineTo(rightHip.x + widen * 1.35, rightHip.y + drop)
    ctx.quadraticCurveTo(
      (leftHip.x + rightHip.x) / 2,
      rightHip.y + drop + scale * 0.12,
      leftHip.x - widen * 1.35,
      leftHip.y + drop,
    )
  } else {
    ctx.lineTo(rightHip.x + widen * 0.55, rightHip.y + drop)
    ctx.lineTo(leftHip.x - widen * 0.55, leftHip.y + drop)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.strokeStyle = ghost ? "#8adcff" : INK
  ctx.lineWidth = ghost ? 4 : 5
  ctx.lineJoin = "round"
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export function drawBuddyCharacter(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  style: BuddyStyle,
) {
  const gender = style.gender ?? "male"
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
  const palette = paletteFor(gender, style)
  const limbBoost = ghost ? 1.18 : 1

  ctx.save()
  ctx.globalAlpha = style.opacity

  const sides: Array<"left" | "right"> = view === "both" ? ["left", "right"] : [view]
  for (const side of sides) {
    const hip = sidePoint(joints, side, "Hip")
    const knee = sidePoint(joints, side, "Knee")
    drawLimb(
      ctx,
      hip,
      knee,
      scale * 0.28 * limbBoost,
      palette.skin,
      dashed,
    )
    if (gender === "male" && hip && knee) {
      drawLimb(
        ctx,
        hip,
        { x: hip.x + (knee.x - hip.x) * 0.42, y: hip.y + (knee.y - hip.y) * 0.42 },
        scale * 0.3 * limbBoost,
        palette.bottoms,
        dashed,
      )
    }
    drawLimb(
      ctx,
      sidePoint(joints, side, "Knee"),
      sidePoint(joints, side, "Ankle"),
      scale * 0.24 * limbBoost,
      palette.skin,
      dashed,
    )
    drawShoe(
      ctx,
      sidePoint(joints, side, "Ankle"),
      sidePoint(joints, side, "Heel"),
      sidePoint(joints, side, "Foot"),
      scale,
      palette.shoe,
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
    ctx.lineTo(rightHip.x + widen * 0.7, rightHip.y + scale * 0.12)
    ctx.lineTo(leftHip.x - widen * 0.7, leftHip.y + scale * 0.12)
    ctx.closePath()
    ctx.fillStyle = palette.jersey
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
      ctx.fillText(palette.mark, (shoulderMid.x + hipMid.x) / 2, (shoulderMid.y + hipMid.y) / 2)
      ctx.restore()
    }
  }
  if (leftHip && rightHip) {
    drawBottoms(ctx, leftHip, rightHip, scale, gender, palette.bottoms, ghost, view)
  }

  for (const side of sides) {
    drawLimb(
      ctx,
      sidePoint(joints, side, "Shoulder"),
      sidePoint(joints, side, "Elbow"),
      scale * 0.22 * limbBoost,
      palette.jersey,
      dashed,
    )
    drawLimb(
      ctx,
      sidePoint(joints, side, "Elbow"),
      sidePoint(joints, side, "Wrist"),
      scale * 0.2 * limbBoost,
      palette.skin,
      dashed,
    )
    const wrist = sidePoint(joints, side, "Wrist")
    if (wrist) drawJoint(ctx, wrist, scale * 0.2, palette.skin, dashed)
  }

  drawHead(ctx, joints, scale, style, gender, palette, view)

  for (const side of sides) {
    const knee = sidePoint(joints, side, "Knee")
    const elbow = sidePoint(joints, side, "Elbow")
    if (knee) drawJoint(ctx, knee, scale * 0.16, palette.accent, dashed)
    if (elbow) drawJoint(ctx, elbow, scale * 0.16, palette.accent, dashed)
  }

  ctx.restore()
}
