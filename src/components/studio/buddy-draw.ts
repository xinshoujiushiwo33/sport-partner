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
  blush: string
  bow: string
  mark: string
}

type PaintMode = "ink" | "fill"

const INK = "#071428"
const OUTLINE = 5.5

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
  if (style.outlineOnly) {
    return {
      skin: "rgba(138, 220, 255, 0.02)",
      hair: "rgba(62, 198, 255, 0.02)",
      jersey: "rgba(62, 198, 255, 0.02)",
      bottoms: "rgba(62, 198, 255, 0.02)",
      shoe: "rgba(138, 220, 255, 0.02)",
      blush: "rgba(255, 122, 160, 0.02)",
      bow: "rgba(255, 225, 74, 0.02)",
      mark: gender === "female" ? "桃" : "冲",
    }
  }
  if (ghost) {
    return {
      skin: "rgba(138, 220, 255, 0.42)",
      hair: "rgba(62, 198, 255, 0.62)",
      jersey: "rgba(62, 198, 255, 0.38)",
      bottoms: "rgba(62, 198, 255, 0.34)",
      shoe: "rgba(138, 220, 255, 0.5)",
      blush: "rgba(138, 220, 255, 0.2)",
      bow: "#8adcff",
      mark: gender === "female" ? "桃" : "冲",
    }
  }
  if (gender === "female") {
    return {
      skin: "#ffe6d4",
      hair: "#7a4334",
      jersey: "#ff86b4",
      bottoms: "#7dffd8",
      shoe: "#ffe56a",
      blush: "#ff9fba",
      bow: "#ffe14a",
      mark: "桃",
    }
  }
  return {
    skin: "#ffe0be",
    hair: "#4a2c1d",
    jersey: "#ff8f33",
    bottoms: "#2f6ad0",
    shoe: "#4dff96",
    blush: "#ffb48f",
    bow: "#ffe14a",
    mark: "冲",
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

function fillCapsule(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  radius: number,
  color: string,
) {
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.lineWidth = Math.max(1, radius * 2)
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
  fillCircle(ctx, from, radius, color)
  fillCircle(ctx, to, radius, color)
}

function armsRaised(joints: BuddyJoints): boolean {
  return (
    Boolean(joints.leftWrist && joints.leftShoulder && joints.leftWrist.y < joints.leftShoulder.y + 10) ||
    Boolean(joints.rightWrist && joints.rightShoulder && joints.rightWrist.y < joints.rightShoulder.y + 10)
  )
}

function headAnchor(joints: BuddyJoints, scale: number): Point | null {
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  return joints.nose ?? (shoulderMid
    ? { x: shoulderMid.x, y: shoulderMid.y - scale * 1.22 }
    : null)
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
    const side = view === "right" ? 1 : -1
    const dirs = view === "both" ? [-1, 1] : [side]
    for (const dir of dirs) {
      ctx.beginPath()
      ctx.ellipse(
        dir * radius * 1.02,
        radius * 0.18,
        radius * 0.42 + grow,
        radius * 0.82 + grow,
        dir * 0.22,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.16, radius * 1.06 + grow, radius * 0.96 + grow, 0, Math.PI, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.2, radius * 1.08 + grow, radius * 0.9 + grow, 0, Math.PI * 1.02, Math.PI * 1.98)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.06, -radius * 0.84)
    ctx.quadraticCurveTo(radius * 0.04, -radius * 1.46 - grow, radius * 0.3, -radius * 0.76)
    ctx.quadraticCurveTo(radius * 0.1, -radius * 1.04, -radius * 0.06, -radius * 0.84)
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
  const radius = scale * 0.24 + grow
  fillCapsule(ctx, back, tip, radius, color)
  fillCircle(ctx, origin, radius * 1.05, color)
}

function drawTorsoMass(
  ctx: CanvasRenderingContext2D,
  leftShoulder: Point,
  rightShoulder: Point,
  leftHip: Point,
  rightHip: Point,
  scale: number,
  view: "left" | "right" | "both",
  color: string,
  grow: number,
) {
  const widen = (view === "both" ? scale * 0.46 : scale * 0.62) + grow
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(leftShoulder.x - widen, leftShoulder.y - grow * 0.4)
  ctx.quadraticCurveTo(
    (leftShoulder.x + rightShoulder.x) / 2,
    Math.min(leftShoulder.y, rightShoulder.y) - scale * 0.12 - grow,
    rightShoulder.x + widen,
    rightShoulder.y - grow * 0.4,
  )
  ctx.quadraticCurveTo(
    rightHip.x + widen * 0.92,
    (rightShoulder.y + rightHip.y) / 2,
    rightHip.x + widen * 0.78,
    rightHip.y + scale * 0.1 + grow,
  )
  ctx.quadraticCurveTo(
    (leftHip.x + rightHip.x) / 2,
    Math.max(leftHip.y, rightHip.y) + scale * 0.18 + grow,
    leftHip.x - widen * 0.78,
    leftHip.y + scale * 0.1 + grow,
  )
  ctx.quadraticCurveTo(
    leftHip.x - widen * 0.92,
    (leftShoulder.y + leftHip.y) / 2,
    leftShoulder.x - widen,
    leftShoulder.y - grow * 0.4,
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
  const widen = (view === "both" ? scale * 0.34 : scale * 0.54) + grow
  const drop = (gender === "female" ? scale * 0.62 : scale * 0.44) + grow
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(leftHip.x - widen, leftHip.y - scale * 0.04)
  ctx.lineTo(rightHip.x + widen, rightHip.y - scale * 0.04)
  if (gender === "female") {
    ctx.quadraticCurveTo(
      rightHip.x + widen * 1.22,
      rightHip.y + drop * 0.55,
      rightHip.x + widen * 1.18,
      rightHip.y + drop,
    )
    ctx.quadraticCurveTo(
      (leftHip.x + rightHip.x) / 2,
      rightHip.y + drop + scale * 0.16,
      leftHip.x - widen * 1.18,
      leftHip.y + drop,
    )
    ctx.quadraticCurveTo(
      leftHip.x - widen * 1.22,
      leftHip.y + drop * 0.55,
      leftHip.x - widen,
      leftHip.y - scale * 0.04,
    )
  } else {
    ctx.quadraticCurveTo(
      rightHip.x + widen * 0.78,
      rightHip.y + drop * 0.7,
      rightHip.x + widen * 0.58,
      rightHip.y + drop,
    )
    ctx.quadraticCurveTo(
      (leftHip.x + rightHip.x) / 2,
      rightHip.y + drop + scale * 0.1,
      leftHip.x - widen * 0.58,
      leftHip.y + drop,
    )
    ctx.quadraticCurveTo(
      leftHip.x - widen * 0.78,
      leftHip.y + drop * 0.7,
      leftHip.x - widen,
      leftHip.y - scale * 0.04,
    )
  }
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
      fillCircle(ctx, shoulder, scale * 0.34 + grow, paintColor(mode, palette.jersey, ghost))
    }
    if (shoulder && elbow) {
      fillCapsule(ctx, shoulder, elbow, scale * 0.3 + grow, paintColor(mode, palette.jersey, ghost))
    }
    if (elbow && wrist) {
      fillCapsule(ctx, elbow, wrist, scale * 0.24 + grow, paintColor(mode, palette.skin, ghost))
    }
    if (wrist) {
      fillCircle(ctx, wrist, scale * 0.24 + grow, paintColor(mode, palette.skin, ghost))
    }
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
  const grow = (mode === "ink" ? OUTLINE : 0) + (ghost ? 3.5 : 0)
  const sides: Array<"left" | "right"> = view === "both" ? ["left", "right"] : [view]
  const leftShoulder = joints.leftShoulder ?? joints.rightShoulder
  const rightShoulder = joints.rightShoulder ?? joints.leftShoulder
  const leftHip = joints.leftHip ?? joints.rightHip
  const rightHip = joints.rightHip ?? joints.leftHip
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const head = headAnchor(joints, scale)
  const radius = scale * 1.22

  if (head) {
    ctx.save()
    ctx.translate(head.x, head.y - radius * 0.1)
    drawHairMass(ctx, gender, radius, paintColor(mode, palette.hair, ghost), view, grow)
    ctx.restore()
  }

  for (const side of sides) {
    const hip = sidePoint(joints, side, "Hip")
    const knee = sidePoint(joints, side, "Knee")
    const ankle = sidePoint(joints, side, "Ankle")
    if (hip && knee) {
      fillCapsule(ctx, hip, knee, scale * 0.38 + grow, paintColor(mode, palette.skin, ghost))
      fillCapsule(
        ctx,
        hip,
        lerp(hip, knee, gender === "female" ? 0.42 : 0.5),
        scale * 0.4 + grow,
        paintColor(mode, palette.bottoms, ghost),
      )
    }
    if (knee && ankle) {
      fillCapsule(ctx, knee, ankle, scale * 0.32 + grow, paintColor(mode, palette.skin, ghost))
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

  if (view === "both" && !armsRaised(joints)) {
    drawArms(ctx, joints, sides, scale, palette, mode, ghost, grow)
  }

  if (leftShoulder && rightShoulder && leftHip && rightHip) {
    drawTorsoMass(
      ctx,
      leftShoulder,
      rightShoulder,
      leftHip,
      rightHip,
      scale,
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

  if (shoulderMid && head) {
    fillCapsule(
      ctx,
      { x: shoulderMid.x, y: shoulderMid.y + scale * 0.02 },
      { x: head.x, y: head.y + radius * 0.42 },
      scale * 0.3 + grow,
      paintColor(mode, palette.skin, ghost),
    )
  }

  if (head) {
    ctx.save()
    ctx.translate(head.x, head.y - radius * 0.1)
    fillCircle(ctx, { x: 0, y: 0 }, radius + grow, paintColor(mode, palette.skin, ghost))
    ctx.restore()
  }

  if (view !== "both" || armsRaised(joints)) {
    drawArms(ctx, joints, sides, scale, palette, mode, ghost, grow)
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
  const radius = scale * 1.22
  const ghost = style.variant === "ghost"

  ctx.save()
  ctx.translate(head.x, head.y - radius * 0.1)
  ctx.rotate(tilt * 0.28)

  ctx.fillStyle = palette.hair
  if (gender === "female") {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.26, radius * 1.02, radius * 0.66, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.64, -radius * 0.06)
    ctx.quadraticCurveTo(-radius * 0.16, -radius * 0.82, radius * 0.18, -radius * 0.16)
    ctx.quadraticCurveTo(-radius * 0.1, -radius * 0.34, -radius * 0.64, -radius * 0.06)
    ctx.fill()
    const dirs = view === "both" ? [-1, 1] : [view === "right" ? 1 : -1]
    for (const dir of dirs) {
      ctx.fillStyle = palette.bow
      ctx.beginPath()
      ctx.ellipse(dir * radius * 0.8, -radius * 0.4, radius * 0.2, radius * 0.13, dir * 0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = palette.hair
    }
  } else {
    ctx.beginPath()
    ctx.ellipse(0, -radius * 0.32, radius * 1.0, radius * 0.6, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.08, -radius * 0.8)
    ctx.quadraticCurveTo(radius * 0.08, -radius * 1.32, radius * 0.34, -radius * 0.68)
    ctx.quadraticCurveTo(radius * 0.1, -radius * 0.94, -radius * 0.08, -radius * 0.8)
    ctx.fill()
  }

  if (!ghost) {
    ctx.fillStyle = palette.blush
    ctx.beginPath()
    ctx.ellipse(-radius * 0.52, radius * 0.28, radius * 0.24, radius * 0.14, 0, 0, Math.PI * 2)
    ctx.ellipse(radius * 0.52, radius * 0.28, radius * 0.24, radius * 0.14, 0, 0, Math.PI * 2)
    ctx.fill()

    const eyeY = radius * 0.02
    for (const eyeX of [-radius * 0.3, radius * 0.3]) {
      ctx.fillStyle = "#fff"
      ctx.beginPath()
      ctx.ellipse(eyeX, eyeY, radius * 0.22, radius * 0.26, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = INK
      ctx.beginPath()
      ctx.ellipse(eyeX + radius * 0.02, eyeY + radius * 0.03, radius * 0.12, radius * 0.15, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#fff"
      ctx.beginPath()
      ctx.arc(eyeX + radius * 0.08, eyeY - radius * 0.06, radius * 0.055, 0, Math.PI * 2)
      ctx.fill()
      if (gender === "female") {
        ctx.strokeStyle = INK
        ctx.lineWidth = 2.2
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(eyeX - radius * 0.17, eyeY - radius * 0.2)
        ctx.quadraticCurveTo(eyeX, eyeY - radius * 0.32, eyeX + radius * 0.17, eyeY - radius * 0.2)
        ctx.stroke()
      }
    }

    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.lineCap = "round"
    ctx.beginPath()
    if (style.tone === "error") {
      ctx.arc(0, radius * 0.5, radius * 0.12, 0, Math.PI * 2)
    } else if (style.tone === "warning") {
      ctx.moveTo(-radius * 0.16, radius * 0.46)
      ctx.lineTo(radius * 0.16, radius * 0.46)
    } else {
      ctx.arc(0, radius * 0.28, radius * 0.24, 0.18 * Math.PI, 0.82 * Math.PI)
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
    30,
    Math.min(82, view === "both" ? Math.max(shoulderWidth * 0.55, torsoLength * 0.38) : torsoLength * 0.42),
  )
  const ghost = style.variant === "ghost"
  const palette = paletteFor(gender, style)

  ctx.save()
  ctx.globalAlpha = style.opacity
  if (ghost) ctx.setLineDash([])

  drawBodyPass(ctx, joints, gender, view, scale, palette, "ink", ghost)
  drawBodyPass(ctx, joints, gender, view, scale, palette, "fill", ghost)

  if (!ghost && shoulderMid && hipMid) {
    ctx.save()
    ctx.fillStyle = "#fff8ee"
    ctx.font = `900 ${Math.round(scale * 0.62)}px sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(palette.mark, (shoulderMid.x + hipMid.x) / 2, (shoulderMid.y + hipMid.y) / 2 + scale * 0.04)
    ctx.restore()
  }

  drawFace(ctx, joints, scale, style, gender, palette, view)
  ctx.restore()
}
