import { POSE, type Landmark, type Point } from "@/lib/pose/types"
import type { CueTone } from "@/lib/squat/analyze"
import type { GhostPose } from "@/lib/squat/ghost"

export type BuddyGender = "male" | "female"

export const BUDDY_NAMES: Record<BuddyGender, string> = {
  male: "男",
  female: "女",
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
  gender?: BuddyGender
}

type BuddyPalette = {
  skin: string
  hair: string
  jersey: string
  bottoms: string
  shoe: string
  trim: string
}

type PaintMode = "ink" | "fill"

const INK = "#071428"
const OUTLINE = 4.2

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

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function paletteFor(gender: BuddyGender, style: BuddyStyle): BuddyPalette {
  const ghost = style.variant === "ghost"
  if (ghost) {
    return {
      skin: "rgba(138, 220, 255, 0.4)",
      hair: "rgba(62, 198, 255, 0.58)",
      jersey: "rgba(62, 198, 255, 0.36)",
      bottoms: "rgba(62, 198, 255, 0.32)",
      shoe: "rgba(138, 220, 255, 0.48)",
      trim: "rgba(186, 236, 255, 0.7)",
    }
  }
  if (gender === "female") {
    return {
      skin: "#e2b08a",
      hair: "#241612",
      jersey: "#1c4a46",
      bottoms: "#17202c",
      shoe: "#f3efe8",
      trim: "#c9a27a",
    }
  }
  return {
    skin: "#d2a078",
    hair: "#1a120e",
    jersey: "#1e2a3c",
    bottoms: "#15202e",
    shoe: "#ece7de",
    trim: "#b89572",
  }
}

function paintColor(mode: PaintMode, fill: string, ghost: boolean): string {
  if (mode === "ink") return ghost ? "#8adcff" : INK
  return fill
}

function fillCircle(
  ctx: CanvasRenderingContext2D,
  point: Point,
  radius: number,
  color: string,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(point.x, point.y, Math.max(0.5, radius), 0, Math.PI * 2)
  ctx.fill()
}

function fillTaperedLimb(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  fromRadius: number,
  toRadius: number,
  color: string,
) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length < 0.6) {
    fillCircle(ctx, from, Math.max(fromRadius, toRadius), color)
    return
  }
  const nx = -dy / length
  const ny = dx / length
  const startAngle = Math.atan2(ny, nx)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(from.x + nx * fromRadius, from.y + ny * fromRadius)
  ctx.lineTo(to.x + nx * toRadius, to.y + ny * toRadius)
  ctx.arc(to.x, to.y, Math.max(0.5, toRadius), startAngle, startAngle + Math.PI)
  ctx.lineTo(from.x - nx * fromRadius, from.y - ny * fromRadius)
  ctx.arc(from.x, from.y, Math.max(0.5, fromRadius), startAngle + Math.PI, startAngle + Math.PI * 2)
  ctx.closePath()
  ctx.fill()
}

function headAnchor(joints: BuddyJoints, scale: number): Point | null {
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  return joints.nose ?? (shoulderMid
    ? { x: shoulderMid.x, y: shoulderMid.y - scale * 0.78 }
    : null)
}

/** Front-view squat landmarks can place the knee on the hip line. Drop the drawn knee so the bend stays readable. */
function readableKnee(
  hip: Point | null,
  knee: Point | null,
  ankle: Point | null,
  scale: number,
): Point | null {
  if (!knee) return null
  if (!hip) return knee
  const drop = knee.y - hip.y
  const minDrop = scale * 0.36
  if (drop >= minDrop) return knee
  const span = ankle ? Math.max(ankle.y - hip.y, minDrop) : minDrop * 1.6
  const target = hip.y + Math.min(span * 0.46, minDrop + scale * 0.12)
  return { x: knee.x, y: Math.max(knee.y, target) }
}

function drawHairMass(
  ctx: CanvasRenderingContext2D,
  gender: BuddyGender,
  radius: number,
  color: string,
  view: "left" | "right" | "both",
  grow: number,
) {
  ctx.fillStyle = color
  if (gender === "female") {
    ctx.beginPath()
    ctx.ellipse(0, radius * 0.08, radius * 1.12 + grow, radius * 1.28 + grow, 0, 0, Math.PI * 2)
    ctx.fill()
    const side = view === "right" ? 1 : -1
    ctx.beginPath()
    ctx.ellipse(
      side * radius * 0.92,
      radius * 0.72,
      radius * 0.34 + grow,
      radius * 1.05 + grow,
      side * 0.18,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.22, radius * 1.04 + grow, radius * 0.86 + grow, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.04, radius * 1.0 + grow, radius * 0.62 + grow, 0, Math.PI * 1.02, Math.PI * 1.98)
    ctx.fill()
  }
}

function drawShoeMass(
  ctx: CanvasRenderingContext2D,
  ankle: Point | null,
  heel: Point | null,
  foot: Point | null,
  scale: number,
  color: string,
  grow: number,
) {
  const origin = ankle ?? heel ?? foot
  if (!origin) return
  const tip = foot ?? ankle ?? origin
  const back = heel ?? ankle ?? origin
  const radius = scale * 0.1 + grow
  fillTaperedLimb(ctx, back, tip, radius * 0.92, radius, color)
  fillCircle(ctx, origin, radius * 0.95, color)
}

function drawTorsoMass(
  ctx: CanvasRenderingContext2D,
  leftShoulder: Point,
  rightShoulder: Point,
  leftHip: Point,
  rightHip: Point,
  scale: number,
  gender: BuddyGender,
  view: "left" | "right" | "both",
  color: string,
  grow: number,
) {
  const sideBoost = view === "both" ? 0 : scale * 0.5
  const shoulderWiden =
    (gender === "male" ? scale * 0.28 : scale * 0.2) + sideBoost + grow
  const waistWiden =
    (gender === "male" ? scale * 0.15 : scale * 0.1) + sideBoost * 0.72 + grow
  const hipWiden =
    (gender === "male" ? scale * 0.17 : scale * 0.22) + sideBoost * 0.82 + grow
  const chestY = (leftShoulder.y + rightShoulder.y) / 2 + scale * 0.2
  const waistY = (leftHip.y + rightHip.y) / 2 - scale * 0.1

  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(leftShoulder.x - shoulderWiden, leftShoulder.y + scale * 0.01)
  ctx.quadraticCurveTo(
    (leftShoulder.x + rightShoulder.x) / 2,
    Math.min(leftShoulder.y, rightShoulder.y) - scale * 0.02 - grow,
    rightShoulder.x + shoulderWiden,
    rightShoulder.y + scale * 0.01,
  )
  ctx.quadraticCurveTo(
    rightShoulder.x + shoulderWiden * 0.9,
    chestY,
    rightHip.x + waistWiden,
    waistY,
  )
  ctx.quadraticCurveTo(
    rightHip.x + hipWiden,
    rightHip.y - scale * 0.04,
    rightHip.x + hipWiden * 0.72,
    rightHip.y - scale * 0.01,
  )
  ctx.quadraticCurveTo(
    (leftHip.x + rightHip.x) / 2,
    Math.max(leftHip.y, rightHip.y) + scale * 0.01,
    leftHip.x - hipWiden * 0.72,
    leftHip.y - scale * 0.01,
  )
  ctx.quadraticCurveTo(
    leftHip.x - hipWiden,
    leftHip.y - scale * 0.04,
    leftHip.x - waistWiden,
    waistY,
  )
  ctx.quadraticCurveTo(
    leftShoulder.x - shoulderWiden * 0.9,
    chestY,
    leftShoulder.x - shoulderWiden,
    leftShoulder.y + scale * 0.01,
  )
  ctx.closePath()
  ctx.fill()
}

function drawBottomsMass(
  ctx: CanvasRenderingContext2D,
  leftHip: Point,
  rightHip: Point,
  scale: number,
  gender: BuddyGender,
  view: "left" | "right" | "both",
  color: string,
  grow: number,
) {
  const widen = (view === "both" ? scale * 0.2 : scale * 0.3) + grow
  const drop = (gender === "female" ? scale * 0.2 : scale * 0.18) + grow
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(leftHip.x - widen, leftHip.y - scale * 0.04)
  ctx.lineTo(rightHip.x + widen, rightHip.y - scale * 0.04)
  ctx.quadraticCurveTo(
    rightHip.x + widen * 0.9,
    rightHip.y + drop * 0.7,
    rightHip.x + widen * 0.62,
    rightHip.y + drop,
  )
  ctx.quadraticCurveTo(
    (leftHip.x + rightHip.x) / 2,
    rightHip.y + drop + scale * 0.03,
    leftHip.x - widen * 0.62,
    leftHip.y + drop,
  )
  ctx.quadraticCurveTo(
    leftHip.x - widen * 0.9,
    leftHip.y + drop * 0.7,
    leftHip.x - widen,
    leftHip.y - scale * 0.04,
  )
  ctx.closePath()
  ctx.fill()
}

function drawArms(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  sides: Array<"left" | "right">,
  scale: number,
  palette: BuddyPalette,
  mode: PaintMode,
  ghost: boolean,
  grow: number,
) {
  for (const side of sides) {
    const shoulder = sidePoint(joints, side, "Shoulder")
    const elbow = sidePoint(joints, side, "Elbow")
    const wrist = sidePoint(joints, side, "Wrist")
    if (shoulder) {
      fillCircle(ctx, shoulder, scale * 0.13 + grow, paintColor(mode, palette.jersey, ghost))
    }
    if (shoulder && elbow) {
      fillTaperedLimb(
        ctx,
        shoulder,
        elbow,
        scale * 0.12 + grow,
        scale * 0.095 + grow,
        paintColor(mode, palette.skin, ghost),
      )
    }
    if (elbow && wrist) {
      fillTaperedLimb(
        ctx,
        elbow,
        wrist,
        scale * 0.092 + grow,
        scale * 0.074 + grow,
        paintColor(mode, palette.skin, ghost),
      )
    }
    if (wrist) {
      fillCircle(ctx, wrist, scale * 0.072 + grow, paintColor(mode, palette.skin, ghost))
    }
  }
}

function drawLegs(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  sides: Array<"left" | "right">,
  scale: number,
  palette: BuddyPalette,
  mode: PaintMode,
  ghost: boolean,
  grow: number,
  layer: "under" | "over",
) {
  for (const side of sides) {
    const hip = sidePoint(joints, side, "Hip")
    const rawKnee = sidePoint(joints, side, "Knee")
    const ankle = sidePoint(joints, side, "Ankle")
    const knee = readableKnee(hip, rawKnee, ankle, scale)
    const thighStart = hip && knee && layer === "over" ? lerp(hip, knee, 0.18) : hip
    if (thighStart && knee) {
      fillTaperedLimb(
        ctx,
        thighStart,
        knee,
        scale * 0.155 + grow,
        scale * 0.125 + grow,
        paintColor(mode, palette.skin, ghost),
      )
    }
    if (knee && ankle) {
      fillTaperedLimb(
        ctx,
        knee,
        ankle,
        scale * 0.115 + grow,
        scale * 0.09 + grow,
        paintColor(mode, palette.skin, ghost),
      )
    }
    drawShoeMass(
      ctx,
      ankle,
      sidePoint(joints, side, "Heel"),
      sidePoint(joints, side, "Foot"),
      scale,
      paintColor(mode, palette.shoe, ghost),
      grow,
    )
  }
}

function drawBodyPass(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  gender: BuddyGender,
  view: "left" | "right" | "both",
  scale: number,
  palette: BuddyPalette,
  mode: PaintMode,
  ghost: boolean,
) {
  const grow = (mode === "ink" ? OUTLINE : 0) + (ghost ? 2.6 : 0)
  const sides: Array<"left" | "right"> = view === "both" ? ["left", "right"] : [view]
  const leftShoulder = joints.leftShoulder ?? joints.rightShoulder
  const rightShoulder = joints.rightShoulder ?? joints.leftShoulder
  const leftHip = joints.leftHip ?? joints.rightHip
  const rightHip = joints.rightHip ?? joints.leftHip
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const head = headAnchor(joints, scale)
  const radius = scale * 0.4

  if (head) {
    ctx.save()
    ctx.translate(head.x, head.y - radius * 0.06)
    drawHairMass(ctx, gender, radius, paintColor(mode, palette.hair, ghost), view, grow)
    ctx.restore()
  }

  drawLegs(ctx, joints, sides, scale, palette, mode, ghost, grow, "under")

  if (leftShoulder && rightShoulder && leftHip && rightHip) {
    drawTorsoMass(
      ctx,
      leftShoulder,
      rightShoulder,
      leftHip,
      rightHip,
      scale,
      gender,
      view,
      paintColor(mode, palette.jersey, ghost),
      grow,
    )
  }
  if (leftHip && rightHip) {
    drawBottomsMass(
      ctx,
      leftHip,
      rightHip,
      scale,
      gender,
      view,
      paintColor(mode, palette.bottoms, ghost),
      grow,
    )
  }

  // Redraw thighs, knees, and shins over the kit so a deep squat still reads as bent legs.
  drawLegs(ctx, joints, sides, scale, palette, mode, ghost, grow, "over")
  drawArms(ctx, joints, sides, scale, palette, mode, ghost, grow)

  if (shoulderMid && head) {
    fillTaperedLimb(
      ctx,
      { x: shoulderMid.x, y: shoulderMid.y + scale * 0.01 },
      { x: head.x, y: head.y + radius * 0.62 },
      scale * 0.1 + grow,
      scale * 0.09 + grow,
      paintColor(mode, palette.skin, ghost),
    )
  }

  if (head) {
    ctx.save()
    ctx.translate(head.x, head.y - radius * 0.06)
    ctx.fillStyle = paintColor(mode, palette.skin, ghost)
    ctx.beginPath()
    ctx.ellipse(0, radius * 0.06, radius * 0.86 + grow, radius * 1.12 + grow, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  if (mode === "fill" && !ghost && leftShoulder && rightShoulder) {
    const neck = midpoint(leftShoulder, rightShoulder)
    if (neck) {
      ctx.fillStyle = palette.skin
      ctx.beginPath()
      ctx.ellipse(neck.x, neck.y + scale * 0.08, scale * 0.11, scale * 0.07, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  scale: number,
  style: BuddyStyle,
  gender: BuddyGender,
  palette: BuddyPalette,
  view: "left" | "right" | "both",
) {
  const head = headAnchor(joints, scale)
  if (!head) return
  const tilt =
    joints.leftShoulder && joints.rightShoulder
      ? Math.atan2(
          joints.rightShoulder.y - joints.leftShoulder.y,
          joints.rightShoulder.x - joints.leftShoulder.x,
        )
      : 0
  const radius = scale * 0.4
  const ghost = style.variant === "ghost"

  ctx.save()
  ctx.translate(head.x, head.y - radius * 0.06)
  ctx.rotate(tilt * 0.18)

  ctx.fillStyle = palette.hair
  if (gender === "female") {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.28, radius * 1.02, radius * 0.72, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.78, radius * 0.02)
    ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.86, radius * 0.28, -radius * 0.1)
    ctx.quadraticCurveTo(-radius * 0.06, -radius * 0.32, -radius * 0.78, radius * 0.02)
    ctx.fill()
    const side = view === "right" ? 1 : view === "left" ? -1 : 1
    ctx.beginPath()
    ctx.ellipse(side * radius * 0.9, radius * 0.62, radius * 0.28, radius * 0.98, side * 0.16, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.32, radius * 0.98, radius * 0.56, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.72, -radius * 0.08)
    ctx.quadraticCurveTo(-radius * 0.1, -radius * 0.7, radius * 0.55, -radius * 0.18)
    ctx.quadraticCurveTo(radius * 0.1, -radius * 0.38, -radius * 0.72, -radius * 0.08)
    ctx.fill()
  }

  if (!ghost) {
    const eyeY = radius * 0.04
    const eyeSpread = view === "both" ? radius * 0.26 : radius * 0.1
    const eyes = view === "both" ? [-eyeSpread, eyeSpread] : [view === "right" ? eyeSpread : -eyeSpread]
    for (const eyeX of eyes) {
      ctx.fillStyle = "#f6f0e8"
      ctx.beginPath()
      ctx.ellipse(eyeX, eyeY, radius * 0.12, radius * 0.062, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#1a120e"
      ctx.beginPath()
      ctx.ellipse(eyeX + radius * 0.012, eyeY + radius * 0.006, radius * 0.04, radius * 0.042, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = "rgba(36, 22, 16, 0.75)"
      ctx.lineWidth = Math.max(1.1, radius * 0.035)
      ctx.beginPath()
      ctx.moveTo(eyeX - radius * 0.13, eyeY - radius * 0.01)
      ctx.quadraticCurveTo(eyeX, eyeY - radius * 0.09, eyeX + radius * 0.13, eyeY - radius * 0.01)
      ctx.stroke()
      ctx.strokeStyle = palette.hair
      ctx.lineWidth = Math.max(1.5, radius * 0.055)
      ctx.lineCap = "round"
      ctx.beginPath()
      ctx.moveTo(eyeX - radius * 0.15, eyeY - radius * 0.15)
      ctx.quadraticCurveTo(eyeX, eyeY - radius * 0.22, eyeX + radius * 0.15, eyeY - radius * 0.14)
      ctx.stroke()
    }

    ctx.strokeStyle = "rgba(92, 54, 40, 0.5)"
    ctx.lineWidth = Math.max(1.1, radius * 0.04)
    ctx.beginPath()
    ctx.moveTo(0, radius * 0.1)
    ctx.lineTo(radius * 0.015, radius * 0.26)
    ctx.stroke()

    ctx.strokeStyle = gender === "female" ? "#8a3d42" : "#5a3228"
    ctx.lineWidth = Math.max(1.5, radius * 0.05)
    ctx.lineCap = "round"
    ctx.beginPath()
    if (style.tone === "error") {
      ctx.moveTo(-radius * 0.12, radius * 0.44)
      ctx.quadraticCurveTo(0, radius * 0.36, radius * 0.12, radius * 0.44)
    } else if (style.tone === "warning") {
      ctx.moveTo(-radius * 0.12, radius * 0.42)
      ctx.lineTo(radius * 0.12, radius * 0.42)
    } else {
      ctx.moveTo(-radius * 0.13, radius * 0.4)
      ctx.quadraticCurveTo(0, radius * 0.48, radius * 0.13, radius * 0.4)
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
    28,
    Math.min(86, view === "both" ? Math.max(shoulderWidth * 0.62, torsoLength * 0.92) : torsoLength * 0.96),
  )
  const ghost = style.variant === "ghost"
  const palette = paletteFor(gender, style)

  ctx.save()
  ctx.globalAlpha = style.opacity
  if (ghost) ctx.setLineDash([])

  drawBodyPass(ctx, joints, gender, view, scale, palette, "ink", ghost)
  drawBodyPass(ctx, joints, gender, view, scale, palette, "fill", ghost)
  coverJoints(ctx, joints, view, scale, palette)
  drawFace(ctx, joints, scale, style, gender, palette, view)
  ctx.restore()
}

function coverJoints(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  view: "left" | "right" | "both",
  scale: number,
  palette: BuddyPalette,
) {
  const sides: Array<"left" | "right"> = view === "both" ? ["left", "right"] : [view]
  for (const side of sides) {
    const hip = sidePoint(joints, side, "Hip")
    const knee = readableKnee(hip, sidePoint(joints, side, "Knee"), sidePoint(joints, side, "Ankle"), scale)
    const elbow = sidePoint(joints, side, "Elbow")
    const ankle = sidePoint(joints, side, "Ankle")
    if (knee) fillCircle(ctx, knee, scale * 0.128, palette.skin)
    if (elbow) fillCircle(ctx, elbow, scale * 0.098, palette.skin)
    if (ankle) fillCircle(ctx, ankle, scale * 0.09, palette.shoe)
  }
}
