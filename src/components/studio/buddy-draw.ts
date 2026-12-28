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

type Palette = {
  skin: string
  skinLight: string
  skinShadow: string
  hair: string
  hairLight: string
  jersey: string
  jerseyLight: string
  jerseyShadow: string
  bottoms: string
  bottomsLight: string
  shoe: string
  shoeDark: string
  lip: string
  brow: string
  eye: string
}

type Figure = {
  joints: BuddyJoints
  gender: BuddyGender
  view: "front" | "side"
  side: "left" | "right"
  facing: 1 | -1
  scale: number
  ghost: boolean
  tone: CueTone
  palette: Palette
}

type BodyMetrics = {
  shoulderHalf: number
  chestHalf: number
  waistHalf: number
  hipHalf: number
  upperArm: number
  forearm: number
  thigh: number
  calf: number
  neck: number
  head: number
}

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

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

function clonePoint(point: Point | null): Point | null {
  return point ? { x: point.x, y: point.y } : null
}

function sidePoint(
  joints: BuddyJoints,
  side: "left" | "right",
  part: "Shoulder" | "Elbow" | "Wrist" | "Hip" | "Knee" | "Ankle" | "Heel" | "Foot",
): Point | null {
  return joints[`${side}${part}`]
}

function pickView(joints: BuddyJoints): { view: "front" | "side"; side: "left" | "right" } {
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
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const hipMid = midpoint(joints.leftHip, joints.rightHip)
  const torsoLength = shoulderMid && hipMid ? distance(shoulderMid, hipMid) : 0
  if (shoulderWidth >= Math.max(22, torsoLength * 0.28) && leftCount >= 3 && rightCount >= 3) {
    return { view: "front", side: "left" }
  }
  return { view: "side", side: leftCount >= rightCount ? "left" : "right" }
}

function paletteFor(gender: BuddyGender, ghost: boolean): Palette {
  if (ghost) {
    return {
      skin: "rgba(138, 220, 255, 0.42)",
      skinLight: "rgba(186, 236, 255, 0.5)",
      skinShadow: "rgba(62, 198, 255, 0.38)",
      hair: "rgba(62, 198, 255, 0.62)",
      hairLight: "rgba(138, 220, 255, 0.5)",
      jersey: "rgba(62, 198, 255, 0.4)",
      jerseyLight: "rgba(138, 220, 255, 0.46)",
      jerseyShadow: "rgba(32, 140, 210, 0.4)",
      bottoms: "rgba(62, 198, 255, 0.36)",
      bottomsLight: "rgba(138, 220, 255, 0.4)",
      shoe: "rgba(186, 236, 255, 0.5)",
      shoeDark: "rgba(62, 198, 255, 0.45)",
      lip: "rgba(186, 236, 255, 0.7)",
      brow: "rgba(62, 198, 255, 0.7)",
      eye: "rgba(32, 140, 210, 0.7)",
    }
  }
  if (gender === "female") {
    return {
      skin: "#c99272",
      skinLight: "#ebc0a0",
      skinShadow: "#9a6248",
      hair: "#1c120e",
      hairLight: "#4a3228",
      jersey: "#163f3c",
      jerseyLight: "#2f736c",
      jerseyShadow: "#0c2826",
      bottoms: "#141a22",
      bottomsLight: "#2c3848",
      shoe: "#f3efe8",
      shoeDark: "#a89f94",
      lip: "#8d4548",
      brow: "#241610",
      eye: "#3a2a22",
    }
  }
  return {
    skin: "#be7d5c",
    skinLight: "#e0b08c",
    skinShadow: "#8c5438",
    hair: "#120e0c",
    hairLight: "#3a2a22",
    jersey: "#182230",
    jerseyLight: "#3a516c",
    jerseyShadow: "#0c1218",
    bottoms: "#10161e",
    bottomsLight: "#2a3646",
    shoe: "#f3efe8",
    shoeDark: "#a89f94",
    lip: "#6a4036",
    brow: "#16100c",
    eye: "#241810",
  }
}

function metricsFor(figure: Figure): BodyMetrics {
  const male = figure.gender === "male"
  const scale = figure.scale
  return {
    shoulderHalf: male ? scale * 0.52 : scale * 0.42,
    chestHalf: male ? scale * 0.46 : scale * 0.36,
    waistHalf: male ? scale * 0.26 : scale * 0.2,
    hipHalf: male ? scale * 0.32 : scale * 0.38,
    upperArm: male ? scale * 0.2 : scale * 0.155,
    forearm: male ? scale * 0.145 : scale * 0.118,
    thigh: male ? scale * 0.2 : scale * 0.186,
    calf: male ? scale * 0.138 : scale * 0.124,
    neck: male ? scale * 0.118 : scale * 0.096,
    head: male ? scale * 0.236 : scale * 0.23,
  }
}

function limbAxis(from: Point, to: Point) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length < 0.6) return { dx: 0, dy: 1, length: 0.6, nx: 1, ny: 0 }
  return { dx, dy, length, nx: -dy / length, ny: dx / length }
}

function facingNormal(from: Point, to: Point, facing: 1 | -1, side: "front" | "back"): Point {
  const axis = limbAxis(from, to)
  const forward = axis.nx * facing >= 0 ? { x: axis.nx, y: axis.ny } : { x: -axis.nx, y: -axis.ny }
  return side === "front" ? forward : { x: -forward.x, y: -forward.y }
}

function shift(point: Point, normal: Point, amount: number): Point {
  return { x: point.x + normal.x * amount, y: point.y + normal.y * amount }
}

function densify(points: Point[], radii: number[], steps = 6): { points: Point[]; radii: number[] } {
  const nextPoints: Point[] = []
  const nextRadii: number[] = []
  for (let index = 0; index < points.length - 1; index += 1) {
    for (let step = 0; step < steps; step += 1) {
      const t = step / steps
      nextPoints.push(lerp(points[index], points[index + 1], t))
      nextRadii.push(radii[index] + (radii[index + 1] - radii[index]) * t)
    }
  }
  nextPoints.push(points[points.length - 1])
  nextRadii.push(radii[radii.length - 1])
  return { points: nextPoints, radii: nextRadii }
}

function ribbonNormals(points: Point[]): Point[] {
  return points.map((_, index) => {
    const prev = points[Math.max(0, index - 1)]
    const next = points[Math.min(points.length - 1, index + 1)]
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const length = Math.hypot(dx, dy) || 1
    return { x: -dy / length, y: dx / length }
  })
}

function paintVolume(
  ctx: CanvasRenderingContext2D,
  base: string,
  light: string,
  shadow: string,
  ghost: boolean,
  from: Point,
  to: Point,
) {
  if (ghost) {
    ctx.fillStyle = base
    ctx.fill()
    return
  }
  const axis = limbAxis(from, to)
  const span = Math.max(18, axis.length * 0.35)
  const gradient = ctx.createLinearGradient(
    from.x + axis.nx * span,
    from.y + axis.ny * span,
    from.x - axis.nx * span,
    from.y - axis.ny * span,
  )
  gradient.addColorStop(0, light)
  gradient.addColorStop(0.38, base)
  gradient.addColorStop(1, shadow)
  ctx.fillStyle = gradient
  ctx.fill()
}

/** Smooth tapered limb with elliptical ends so joints do not read as separate circles. */
function fillLimb(
  ctx: CanvasRenderingContext2D,
  rawPoints: Point[],
  rawRadii: number[],
  base: string,
  light: string,
  shadow: string,
  ghost: boolean,
) {
  if (rawPoints.length < 2) return
  const { points, radii } = densify(rawPoints, rawRadii)
  const normals = ribbonNormals(points)
  const start = points[0]
  const end = points[points.length - 1]
  const startAxis = limbAxis(points[0], points[1])
  const endAxis = limbAxis(points[points.length - 2], points[points.length - 1])

  ctx.beginPath()
  ctx.moveTo(start.x + normals[0].x * radii[0], start.y + normals[0].y * radii[0])
  for (let index = 1; index < points.length; index += 1) {
    const prev = points[index - 1]
    const current = points[index]
    ctx.quadraticCurveTo(
      prev.x + normals[index - 1].x * radii[index - 1],
      prev.y + normals[index - 1].y * radii[index - 1],
      (prev.x + current.x) / 2 + ((normals[index - 1].x + normals[index].x) / 2) * ((radii[index - 1] + radii[index]) / 2),
      (prev.y + current.y) / 2 + ((normals[index - 1].y + normals[index].y) / 2) * ((radii[index - 1] + radii[index]) / 2),
    )
  }
  ctx.lineTo(
    end.x + normals[normals.length - 1].x * radii[radii.length - 1],
    end.y + normals[normals.length - 1].y * radii[radii.length - 1],
  )
  ctx.quadraticCurveTo(
    end.x + (endAxis.dx / endAxis.length) * radii[radii.length - 1] * 0.72,
    end.y + (endAxis.dy / endAxis.length) * radii[radii.length - 1] * 0.72,
    end.x - normals[normals.length - 1].x * radii[radii.length - 1],
    end.y - normals[normals.length - 1].y * radii[radii.length - 1],
  )
  for (let index = points.length - 1; index > 0; index -= 1) {
    const current = points[index]
    const prev = points[index - 1]
    ctx.quadraticCurveTo(
      current.x - normals[index].x * radii[index],
      current.y - normals[index].y * radii[index],
      (current.x + prev.x) / 2 - ((normals[index].x + normals[index - 1].x) / 2) * ((radii[index] + radii[index - 1]) / 2),
      (current.y + prev.y) / 2 - ((normals[index].y + normals[index - 1].y) / 2) * ((radii[index] + radii[index - 1]) / 2),
    )
  }
  ctx.lineTo(start.x - normals[0].x * radii[0], start.y - normals[0].y * radii[0])
  ctx.quadraticCurveTo(
    start.x - (startAxis.dx / startAxis.length) * radii[0] * 0.55,
    start.y - (startAxis.dy / startAxis.length) * radii[0] * 0.55,
    start.x + normals[0].x * radii[0],
    start.y + normals[0].y * radii[0],
  )
  ctx.closePath()
  paintVolume(ctx, base, light, shadow, ghost, start, end)

  if (!ghost) {
    ctx.save()
    ctx.clip()
    ctx.strokeStyle = light
    ctx.globalAlpha = 0.22
    ctx.lineWidth = Math.max(1.2, radii[0] * 0.22)
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(start.x + normals[0].x * radii[0] * 0.32, start.y + normals[0].y * radii[0] * 0.32)
    for (let index = 1; index < points.length; index += 1) {
      ctx.lineTo(points[index].x + normals[index].x * radii[index] * 0.32, points[index].y + normals[index].y * radii[index] * 0.32)
    }
    ctx.stroke()
    ctx.restore()
  }
}

function traceSmooth(ctx: CanvasRenderingContext2D, points: Point[], close: boolean) {
  if (points.length < 2) return
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y)
  } else {
    for (let index = 1; index < points.length - 1; index += 1) {
      const current = points[index]
      const next = points[index + 1]
      ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2)
    }
    const last = points[points.length - 1]
    ctx.lineTo(last.x, last.y)
  }
  if (close) ctx.closePath()
}

/**
 * Demo squat joints can place the knee on the hip line.
 * Drop and open the drawn knee so thighs and shins stay readable.
 */
function readableKnee(
  hip: Point | null,
  knee: Point | null,
  ankle: Point | null,
  scale: number,
  view: "front" | "side",
  side: "left" | "right",
  facing: 1 | -1,
): Point | null {
  if (!knee) return null
  if (!hip) return knee
  const next = { x: knee.x, y: knee.y }
  const drop = knee.y - hip.y
  const minDrop = scale * (view === "front" ? 1.02 : 1.05)
  if (drop < scale * 0.55) {
    const room = ankle ? Math.max(ankle.y - hip.y, minDrop * 1.2) : minDrop * 1.6
    next.y = hip.y + Math.min(Math.max(minDrop, room * 0.5), room * 0.64)
  }
  if (view === "front" && drop < scale * 0.78) {
    const outward = side === "left" ? -1 : 1
    next.x = hip.x + outward * Math.max(Math.abs(knee.x - hip.x), scale * 0.54)
  }
  if (view === "side" && drop < scale * 0.7) {
    next.x = hip.x + facing * Math.max((knee.x - hip.x) * facing, scale * 0.56)
  }
  return next
}

function prepareJoints(joints: BuddyJoints, figure: Omit<Figure, "joints">): BuddyJoints {
  const next: BuddyJoints = {
    nose: clonePoint(joints.nose),
    leftShoulder: clonePoint(joints.leftShoulder),
    rightShoulder: clonePoint(joints.rightShoulder),
    leftElbow: clonePoint(joints.leftElbow),
    rightElbow: clonePoint(joints.rightElbow),
    leftWrist: clonePoint(joints.leftWrist),
    rightWrist: clonePoint(joints.rightWrist),
    leftHip: clonePoint(joints.leftHip),
    rightHip: clonePoint(joints.rightHip),
    leftKnee: clonePoint(joints.leftKnee),
    rightKnee: clonePoint(joints.rightKnee),
    leftAnkle: clonePoint(joints.leftAnkle),
    rightAnkle: clonePoint(joints.rightAnkle),
    leftHeel: clonePoint(joints.leftHeel),
    rightHeel: clonePoint(joints.rightHeel),
    leftFoot: clonePoint(joints.leftFoot),
    rightFoot: clonePoint(joints.rightFoot),
  }
  const sides: Array<"left" | "right"> = figure.view === "front" ? ["left", "right"] : [figure.side]
  for (const side of sides) {
    const knee = readableKnee(
      sidePoint(next, side, "Hip"),
      sidePoint(next, side, "Knee"),
      sidePoint(next, side, "Ankle"),
      figure.scale,
      figure.view,
      side,
      figure.facing,
    )
    if (side === "left") next.leftKnee = knee
    else next.rightKnee = knee
  }
  return next
}

function headAnchor(joints: BuddyJoints, scale: number): Point | null {
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  if (joints.nose) return { x: joints.nose.x, y: joints.nose.y + scale * 0.09 }
  return shoulderMid ? { x: shoulderMid.x, y: shoulderMid.y - scale * 0.52 } : null
}

function facingFromJoints(joints: BuddyJoints, side: "left" | "right"): 1 | -1 {
  const shoulder = sidePoint(joints, side, "Shoulder")
  const heel = sidePoint(joints, side, "Heel")
  const foot = sidePoint(joints, side, "Foot")
  if (heel && foot && Math.abs(foot.x - heel.x) > 2) return foot.x >= heel.x ? 1 : -1
  if (joints.nose && shoulder) return joints.nose.x >= shoulder.x ? 1 : -1
  return 1
}

function drawShoe(
  ctx: CanvasRenderingContext2D,
  ankle: Point | null,
  heel: Point | null,
  foot: Point | null,
  figure: Figure,
) {
  const origin = ankle ?? heel ?? foot
  if (!origin) return
  const tip = foot ?? origin
  const back = heel ?? origin
  const dx = tip.x - back.x
  const length = Math.hypot(dx, tip.y - back.y)
  const dirX = length > 1 ? dx / length : figure.facing
  const heelPoint = {
    x: origin.x - dirX * figure.scale * 0.12,
    y: origin.y + figure.scale * 0.03,
  }
  const toePoint = {
    x: origin.x + dirX * figure.scale * 0.32,
    y: origin.y + figure.scale * 0.048,
  }
  fillLimb(
    ctx,
    [heelPoint, lerp(heelPoint, toePoint, 0.55), toePoint],
    [figure.scale * 0.07, figure.scale * 0.082, figure.scale * 0.055],
    figure.palette.shoe,
    "#ffffff",
    figure.palette.shoeDark,
    figure.ghost,
  )
}

function drawHand(ctx: CanvasRenderingContext2D, elbow: Point, wrist: Point, figure: Figure) {
  const axis = limbAxis(elbow, wrist)
  const palm = {
    x: wrist.x + (axis.dx / axis.length) * figure.scale * 0.12,
    y: wrist.y + (axis.dy / axis.length) * figure.scale * 0.12,
  }
  const metrics = metricsFor(figure)
  fillLimb(
    ctx,
    [wrist, palm],
    [metrics.forearm * 0.9, metrics.forearm * 0.64],
    figure.palette.skin,
    figure.palette.skinLight,
    figure.palette.skinShadow,
    figure.ghost,
  )
  const thumb = {
    x: palm.x + axis.nx * figure.scale * 0.05,
    y: palm.y + axis.ny * figure.scale * 0.05,
  }
  fillLimb(
    ctx,
    [lerp(wrist, palm, 0.28), thumb],
    [metrics.forearm * 0.26, metrics.forearm * 0.18],
    figure.palette.skin,
    figure.palette.skinLight,
    figure.palette.skinShadow,
    figure.ghost,
  )
}

function armRoot(figure: Figure, side: "left" | "right", shoulder: Point): Point {
  if (figure.view === "front") {
    const outward = side === "left" ? -1 : 1
    return {
      x: shoulder.x + outward * figure.scale * 0.02,
      y: shoulder.y + figure.scale * 0.03,
    }
  }
  return {
    x: shoulder.x + figure.facing * figure.scale * 0.02,
    y: shoulder.y + figure.scale * 0.04,
  }
}

function drawArm(ctx: CanvasRenderingContext2D, figure: Figure, side: "left" | "right", from = 0) {
  const { joints, palette, ghost } = figure
  const metrics = metricsFor(figure)
  const shoulder = sidePoint(joints, side, "Shoulder")
  const elbow = sidePoint(joints, side, "Elbow")
  const wrist = sidePoint(joints, side, "Wrist")
  if (!shoulder || !elbow) return

  const root = armRoot(figure, side, shoulder)
  const sleeveEnd = lerp(root, elbow, 0.34)
  const start = from > 0 ? lerp(root, elbow, from) : root
  const sideBoost = figure.view === "side" ? 1.38 : 1

  // Upper arm is the shirt sleeve, so the shoulder reads as one piece with the torso.
  if (from < 0.2) {
    fillLimb(
      ctx,
      [lerp(shoulder, root, 0.15), root, sleeveEnd],
      [
        metrics.upperArm * 1.22 * sideBoost,
        metrics.upperArm * 1.14 * sideBoost,
        metrics.upperArm * 1.02 * sideBoost,
      ],
      palette.jersey,
      palette.jerseyLight,
      palette.jerseyShadow,
      ghost,
    )
  }

  const skinStart = from > 0.34 ? start : sleeveEnd
  const points = wrist
    ? [skinStart, lerp(skinStart, elbow, 0.5), elbow, lerp(elbow, wrist, 0.52), wrist]
    : [skinStart, lerp(skinStart, elbow, 0.5), elbow]
  const radii = wrist
    ? [
        metrics.upperArm * 0.98 * sideBoost,
        metrics.upperArm * 0.92 * sideBoost,
        metrics.upperArm * 0.82 * sideBoost,
        metrics.forearm * 1.02 * sideBoost,
        metrics.forearm * 0.74 * sideBoost,
      ]
    : [metrics.upperArm * 0.98 * sideBoost, metrics.upperArm * 0.92 * sideBoost, metrics.upperArm * 0.82 * sideBoost]
  fillLimb(ctx, points, radii, palette.skin, palette.skinLight, palette.skinShadow, ghost)
  if (wrist) drawHand(ctx, elbow, wrist, figure)
}

function drawLeg(ctx: CanvasRenderingContext2D, figure: Figure, side: "left" | "right") {
  const { joints, palette, ghost } = figure
  const metrics = metricsFor(figure)
  const hip = sidePoint(joints, side, "Hip")
  const knee = sidePoint(joints, side, "Knee")
  const ankle = sidePoint(joints, side, "Ankle")
  if (!hip || !knee) return

  const start = lerp(hip, knee, 0.04)
  const thighMid = lerp(start, knee, 0.46)
  const points = ankle
    ? [start, thighMid, knee, lerp(knee, ankle, 0.36), lerp(knee, ankle, 0.7), ankle]
    : [start, thighMid, knee]
  const radii = ankle
    ? [
        metrics.thigh * 1.08,
        metrics.thigh,
        metrics.thigh * 0.76,
        metrics.calf * 1.12,
        metrics.calf * 0.88,
        metrics.calf * 0.66,
      ]
    : [metrics.thigh * 1.08, metrics.thigh, metrics.thigh * 0.76]
  fillLimb(ctx, points, radii, palette.skin, palette.skinLight, palette.skinShadow, ghost)
  drawShoe(ctx, ankle, sidePoint(joints, side, "Heel"), sidePoint(joints, side, "Foot"), figure)
}

function frontTorsoFrame(figure: Figure) {
  const { joints, scale, gender } = figure
  const leftShoulder = joints.leftShoulder ?? joints.rightShoulder
  const rightShoulder = joints.rightShoulder ?? joints.leftShoulder
  const leftHip = joints.leftHip ?? joints.rightHip
  const rightHip = joints.rightHip ?? joints.leftHip
  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) return null

  const leftX = Math.min(leftShoulder.x, rightShoulder.x)
  const rightX = Math.max(leftShoulder.x, rightShoulder.x)
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
  const hipY = (leftHip.y + rightHip.y) / 2
  const cx = (leftX + rightX) / 2
  const hipCx = (leftHip.x + rightHip.x) / 2
  const metrics = metricsFor(figure)
  const shoulderHalf = Math.max((rightX - leftX) / 2 + scale * 0.06, metrics.shoulderHalf)
  const chestHalf = Math.max(shoulderHalf - scale * (gender === "male" ? 0.02 : 0.04), metrics.chestHalf)
  const waistHalf = Math.min(metrics.waistHalf, chestHalf * (gender === "male" ? 0.58 : 0.54))
  const hipHalf = Math.max(metrics.hipHalf, waistHalf * (gender === "female" ? 1.52 : 1.16))
  return {
    cx,
    hipCx,
    shoulderY,
    hipY,
    shoulderHalf,
    chestHalf,
    waistHalf,
    hipHalf,
    chestY: shoulderY + (hipY - shoulderY) * 0.26,
    waistY: shoulderY + (hipY - shoulderY) * 0.62,
    hemY: hipY + scale * 0.1,
  }
}

function traceFrontTorso(ctx: CanvasRenderingContext2D, figure: Figure) {
  const frame = frontTorsoFrame(figure)
  if (!frame) return false
  const { scale, gender } = figure
  const { cx, hipCx, shoulderY, hipY, shoulderHalf, chestHalf, waistHalf, hipHalf, chestY, waistY, hemY } = frame
  const deltoid = scale * (gender === "male" ? 0.16 : 0.12)

  ctx.beginPath()
  ctx.moveTo(cx - shoulderHalf - deltoid * 0.35, shoulderY + scale * 0.1)
  ctx.quadraticCurveTo(cx - shoulderHalf - deltoid, shoulderY + scale * 0.02, cx - shoulderHalf * 0.72, shoulderY - scale * 0.1)
  ctx.quadraticCurveTo(cx - scale * 0.12, shoulderY - scale * 0.08, cx - scale * 0.08, shoulderY - scale * 0.02)
  ctx.quadraticCurveTo(cx, shoulderY + scale * 0.04, cx + scale * 0.08, shoulderY - scale * 0.02)
  ctx.quadraticCurveTo(cx + scale * 0.12, shoulderY - scale * 0.08, cx + shoulderHalf * 0.72, shoulderY - scale * 0.1)
  ctx.quadraticCurveTo(cx + shoulderHalf + deltoid, shoulderY + scale * 0.02, cx + shoulderHalf + deltoid * 0.35, shoulderY + scale * 0.1)
  ctx.bezierCurveTo(cx + chestHalf * 1.04, chestY, hipCx + waistHalf * 1.12, waistY, hipCx + hipHalf, hipY)
  ctx.quadraticCurveTo(hipCx + hipHalf * 0.46, hemY, hipCx, hemY + scale * 0.02)
  ctx.quadraticCurveTo(hipCx - hipHalf * 0.46, hemY, hipCx - hipHalf, hipY)
  ctx.bezierCurveTo(hipCx - waistHalf * 1.12, waistY, cx - chestHalf * 1.04, chestY, cx - shoulderHalf - deltoid * 0.35, shoulderY + scale * 0.1)
  ctx.closePath()
  return true
}

function drawFrontJersey(ctx: CanvasRenderingContext2D, figure: Figure) {
  if (!traceFrontTorso(ctx, figure)) return
  const frame = frontTorsoFrame(figure)
  if (!frame) return
  paintVolume(
    ctx,
    figure.palette.jersey,
    figure.palette.jerseyLight,
    figure.palette.jerseyShadow,
    figure.ghost,
    { x: frame.cx - frame.shoulderHalf, y: frame.shoulderY },
    { x: frame.cx + frame.hipHalf, y: frame.hemY },
  )

  if (figure.ghost) return
  ctx.save()
  traceFrontTorso(ctx, figure)
  ctx.clip()
  const glow = ctx.createRadialGradient(
    frame.cx - frame.chestHalf * 0.18,
    frame.chestY,
    figure.scale * 0.06,
    frame.cx,
    frame.chestY,
    frame.chestHalf * 1.35,
  )
  glow.addColorStop(0, "rgba(255,255,255,0.18)")
  glow.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = glow
  ctx.fillRect(
    frame.cx - frame.shoulderHalf - figure.scale * 0.2,
    frame.shoulderY - figure.scale,
    frame.shoulderHalf * 2 + figure.scale * 0.4,
    frame.hemY - frame.shoulderY + figure.scale,
  )
  if (figure.gender === "male") {
    ctx.strokeStyle = "rgba(255,255,255,0.08)"
    ctx.lineWidth = Math.max(1.2, figure.scale * 0.018)
    ctx.beginPath()
    ctx.moveTo(frame.cx, frame.chestY - figure.scale * 0.04)
    ctx.quadraticCurveTo(frame.cx, frame.waistY, frame.cx, frame.hemY - figure.scale * 0.04)
    ctx.stroke()
  }
  ctx.restore()
}

function outwardNormal(hip: Point, knee: Point, outward: 1 | -1): Point {
  const axis = limbAxis(hip, knee)
  if (axis.nx * outward >= 0) return { x: axis.nx, y: axis.ny }
  return { x: -axis.nx, y: -axis.ny }
}

function drawFrontShorts(ctx: CanvasRenderingContext2D, figure: Figure) {
  const { joints, scale, palette, ghost } = figure
  const leftHip = joints.leftHip ?? joints.rightHip
  const rightHip = joints.rightHip ?? joints.leftHip
  const leftKnee = joints.leftKnee ?? leftHip
  const rightKnee = joints.rightKnee ?? rightHip
  if (!leftHip || !rightHip || !leftKnee || !rightKnee) return

  const metrics = metricsFor(figure)
  const leftHem = lerp(leftHip, leftKnee, 0.5)
  const rightHem = lerp(rightHip, rightKnee, 0.5)
  const leftOut = outwardNormal(leftHip, leftKnee, -1)
  const rightOut = outwardNormal(rightHip, rightKnee, 1)
  const hipY = (leftHip.y + rightHip.y) / 2
  const midX = (leftHip.x + rightHip.x) / 2
  const leftOuterHip = shift(leftHip, leftOut, metrics.thigh * 1.02)
  const rightOuterHip = shift(rightHip, rightOut, metrics.thigh * 1.02)
  const leftOuterHem = shift(leftHem, leftOut, metrics.thigh * 0.92)
  const rightOuterHem = shift(rightHem, rightOut, metrics.thigh * 0.92)
  const leftInnerHem = shift(leftHem, leftOut, -metrics.thigh * 0.7)
  const rightInnerHem = shift(rightHem, rightOut, -metrics.thigh * 0.7)
  const crotch = { x: midX, y: hipY + scale * 0.2 }

  ctx.beginPath()
  ctx.moveTo(leftOuterHip.x, Math.min(leftOuterHip.y, hipY) - scale * 0.02)
  ctx.quadraticCurveTo(midX, hipY - scale * 0.12, rightOuterHip.x, Math.min(rightOuterHip.y, hipY) - scale * 0.02)
  ctx.quadraticCurveTo(rightOuterHem.x, (rightOuterHip.y + rightOuterHem.y) / 2, rightOuterHem.x, rightOuterHem.y)
  ctx.quadraticCurveTo(rightHem.x, rightHem.y + scale * 0.07, rightInnerHem.x, rightInnerHem.y)
  ctx.quadraticCurveTo((rightInnerHem.x + crotch.x) / 2, crotch.y - scale * 0.02, crotch.x, crotch.y)
  ctx.quadraticCurveTo((leftInnerHem.x + crotch.x) / 2, crotch.y - scale * 0.02, leftInnerHem.x, leftInnerHem.y)
  ctx.quadraticCurveTo(leftHem.x, leftHem.y + scale * 0.07, leftOuterHem.x, leftOuterHem.y)
  ctx.quadraticCurveTo(leftOuterHem.x, (leftOuterHip.y + leftOuterHem.y) / 2, leftOuterHip.x, Math.min(leftOuterHip.y, hipY) - scale * 0.02)
  ctx.closePath()
  paintVolume(ctx, palette.bottoms, palette.bottomsLight, palette.bottoms, ghost, leftHip, rightHip)
}

function drawNeck(ctx: CanvasRenderingContext2D, figure: Figure) {
  const { joints, scale, palette, ghost, view, facing } = figure
  const head = headAnchor(joints, scale)
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  if (!head || !shoulderMid) return
  const metrics = metricsFor(figure)
  const neckBase =
    view === "side"
      ? { x: shoulderMid.x - facing * scale * 0.01, y: shoulderMid.y + scale * 0.01 }
      : { x: shoulderMid.x, y: shoulderMid.y + scale * 0.01 }
  fillLimb(
    ctx,
    [neckBase, { x: head.x + (view === "side" ? facing * metrics.head * 0.02 : 0), y: head.y + metrics.head * 0.92 }],
    [metrics.neck * 1.02, metrics.neck * 0.9],
    palette.skin,
    palette.skinLight,
    palette.skinShadow,
    ghost,
  )
}

function drawHead(ctx: CanvasRenderingContext2D, figure: Figure) {
  const { joints, scale, palette, ghost, gender, view, facing } = figure
  const head = headAnchor(joints, scale)
  if (!head) return
  const radius = metricsFor(figure).head

  drawNeck(ctx, figure)

  ctx.save()
  ctx.translate(head.x, head.y)
  if (view === "side") ctx.scale(facing, 1)

  ctx.fillStyle = palette.hair
  if (gender === "female") {
    ctx.beginPath()
    ctx.ellipse(
      view === "side" ? -radius * 0.16 : 0,
      radius * 0.28,
      radius * (view === "side" ? 0.72 : 0.84),
      radius * 1.22,
      0,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }

  ctx.beginPath()
  if (view === "side") {
    ctx.moveTo(-radius * 0.5, -radius * 0.18)
    ctx.quadraticCurveTo(-radius * 0.66, radius * 0.16, -radius * 0.4, radius * 0.58)
    ctx.quadraticCurveTo(-radius * 0.08, radius * 0.96, radius * 0.2, radius * 0.84)
    ctx.quadraticCurveTo(radius * 0.42, radius * 0.68, radius * 0.4, radius * 0.38)
    ctx.quadraticCurveTo(radius * 0.52, radius * 0.24, radius * 0.58, radius * 0.14)
    ctx.quadraticCurveTo(radius * 0.44, radius * 0.06, radius * 0.38, -radius * 0.02)
    ctx.quadraticCurveTo(radius * 0.48, -radius * 0.18, radius * 0.28, -radius * 0.42)
    ctx.quadraticCurveTo(radius * 0.02, -radius * 0.92, -radius * 0.28, -radius * 0.84)
    ctx.quadraticCurveTo(-radius * 0.54, -radius * 0.66, -radius * 0.5, -radius * 0.18)
  } else {
    ctx.moveTo(-radius * 0.56, -radius * 0.16)
    ctx.quadraticCurveTo(-radius * 0.64, radius * 0.22, -radius * 0.42, radius * 0.68)
    ctx.quadraticCurveTo(-radius * 0.18, radius * 1.0, 0, radius * 1.02)
    ctx.quadraticCurveTo(radius * 0.18, radius * 1.0, radius * 0.42, radius * 0.68)
    ctx.quadraticCurveTo(radius * 0.64, radius * 0.22, radius * 0.56, -radius * 0.16)
    ctx.quadraticCurveTo(radius * 0.46, -radius * 0.78, 0, -radius * 0.9)
    ctx.quadraticCurveTo(-radius * 0.46, -radius * 0.78, -radius * 0.56, -radius * 0.16)
  }
  ctx.closePath()
  paintVolume(
    ctx,
    palette.skin,
    palette.skinLight,
    palette.skinShadow,
    ghost,
    { x: -radius, y: -radius },
    { x: radius, y: radius },
  )

  if (!ghost) {
    ctx.fillStyle = palette.skinShadow
    ctx.globalAlpha = 0.28
    ctx.beginPath()
    if (view === "side") {
      ctx.ellipse(-radius * 0.16, radius * 0.08, radius * 0.07, radius * 0.12, 0.1, 0, Math.PI * 2)
    } else {
      ctx.ellipse(-radius * 0.56, radius * 0.08, radius * 0.06, radius * 0.11, 0, 0, Math.PI * 2)
      ctx.ellipse(radius * 0.56, radius * 0.08, radius * 0.06, radius * 0.11, 0, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.globalAlpha = 1
  }

  ctx.fillStyle = palette.hair
  if (gender === "female") {
    ctx.beginPath()
    ctx.ellipse(view === "side" ? -radius * 0.02 : 0, -radius * 0.28, radius * 0.8, radius * 0.5, 0, Math.PI, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.56, -radius * 0.02)
    ctx.quadraticCurveTo(-radius * 0.04, -radius * 0.62, radius * 0.34, -radius * 0.16)
    ctx.quadraticCurveTo(-radius * 0.06, -radius * 0.18, -radius * 0.56, -radius * 0.02)
    ctx.fill()
    if (view === "front") {
      ctx.beginPath()
      ctx.ellipse(-radius * 0.7, radius * 0.55, radius * 0.16, radius * 0.7, -0.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(radius * 0.7, radius * 0.55, radius * 0.16, radius * 0.7, 0.1, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.ellipse(-radius * 0.5, radius * 0.72, radius * 0.18, radius * 0.82, -0.18, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    ctx.beginPath()
    ctx.ellipse(view === "side" ? -radius * 0.02 : 0, -radius * 0.34, radius * 0.74, radius * 0.4, 0, Math.PI * 1.02, Math.PI * 1.98)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-radius * 0.52, -radius * 0.12)
    ctx.quadraticCurveTo(radius * 0.04, -radius * 0.58, radius * 0.46, -radius * 0.22)
    ctx.quadraticCurveTo(radius * 0.04, -radius * 0.26, -radius * 0.52, -radius * 0.12)
    ctx.fill()
  }

  if (!ghost) drawFace(ctx, figure, radius)
  ctx.restore()
}

function drawFace(ctx: CanvasRenderingContext2D, figure: Figure, radius: number) {
  const { gender, view, tone, palette } = figure
  const eyeY = -radius * 0.02
  const eyes = view === "front" ? [-radius * 0.2, radius * 0.2] : [radius * 0.22]

  for (const eyeX of eyes) {
    ctx.fillStyle = "#f4efe9"
    ctx.beginPath()
    ctx.ellipse(
      eyeX,
      eyeY,
      radius * (view === "side" ? 0.07 : 0.084),
      radius * 0.028,
      view === "side" ? -0.08 : 0,
      0,
      Math.PI * 2,
    )
    ctx.fill()
    ctx.fillStyle = palette.eye
    ctx.beginPath()
    ctx.ellipse(eyeX + radius * 0.004, eyeY, radius * 0.022, radius * 0.024, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = "rgba(255,255,255,0.7)"
    ctx.beginPath()
    ctx.arc(eyeX + radius * 0.01, eyeY - radius * 0.008, radius * 0.008, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = palette.brow
    ctx.lineWidth = Math.max(1.5, radius * 0.05)
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(eyeX - radius * 0.12, eyeY - radius * 0.12)
    ctx.quadraticCurveTo(eyeX + radius * 0.01, eyeY - radius * 0.18, eyeX + radius * 0.13, eyeY - radius * 0.1)
    ctx.stroke()
  }

  ctx.strokeStyle = "rgba(92, 54, 40, 0.55)"
  ctx.lineWidth = Math.max(1.1, radius * 0.03)
  ctx.beginPath()
  if (view === "front") {
    ctx.moveTo(0, radius * 0.06)
    ctx.quadraticCurveTo(radius * 0.04, radius * 0.2, 0, radius * 0.28)
  } else {
    ctx.moveTo(radius * 0.32, radius * 0.04)
    ctx.quadraticCurveTo(radius * 0.48, radius * 0.12, radius * 0.34, radius * 0.24)
  }
  ctx.stroke()

  ctx.fillStyle = palette.lip
  ctx.beginPath()
  const mouthX = view === "front" ? 0 : radius * 0.28
  if (tone === "error") {
    ctx.ellipse(mouthX, radius * 0.48, radius * 0.1, radius * 0.028, 0, 0, Math.PI * 2)
  } else if (tone === "warning") {
    ctx.ellipse(mouthX, radius * 0.47, radius * 0.1, radius * 0.022, 0, 0, Math.PI * 2)
  } else {
    ctx.ellipse(mouthX, radius * 0.46, radius * 0.11, radius * 0.03, 0, 0, Math.PI * 2)
  }
  ctx.fill()

  if (gender === "male") {
    ctx.strokeStyle = "rgba(90, 52, 38, 0.32)"
    ctx.lineWidth = Math.max(1.2, radius * 0.038)
    ctx.beginPath()
    if (view === "front") {
      ctx.moveTo(-radius * 0.28, radius * 0.68)
      ctx.quadraticCurveTo(0, radius * 0.9, radius * 0.28, radius * 0.68)
    } else {
      ctx.moveTo(-radius * 0.06, radius * 0.6)
      ctx.quadraticCurveTo(radius * 0.16, radius * 0.82, radius * 0.3, radius * 0.68)
    }
    ctx.stroke()
  }
}

function sideBodyPoints(figure: Figure): { front: Point[]; back: Point[]; hip: Point; shoulder: Point; outline: Point[] } | null {
  const { joints, scale, gender, side, facing } = figure
  const shoulder = sidePoint(joints, side, "Shoulder") ?? midpoint(joints.leftShoulder, joints.rightShoulder)
  const hip = sidePoint(joints, side, "Hip") ?? midpoint(joints.leftHip, joints.rightHip)
  const knee = sidePoint(joints, side, "Knee")
  const ankle = sidePoint(joints, side, "Ankle")
  if (!shoulder || !hip || !knee || !ankle) return null

  const male = gender === "male"
  const chest = lerp(shoulder, hip, 0.22)
  const rib = lerp(shoulder, hip, 0.42)
  const waist = lerp(shoulder, hip, 0.64)
  const thigh = lerp(hip, knee, 0.4)
  const shin = lerp(knee, ankle, 0.42)
  const torsoFront = facingNormal(shoulder, hip, facing, "front")
  const torsoBack = facingNormal(shoulder, hip, facing, "back")
  const thighFront = facingNormal(hip, knee, facing, "front")
  const thighBack = facingNormal(hip, knee, facing, "back")
  const shinFront = facingNormal(knee, ankle, facing, "front")
  const shinBack = facingNormal(knee, ankle, facing, "back")

  const front = [
    shift(shoulder, torsoFront, scale * (male ? 0.28 : 0.24)),
    shift(chest, torsoFront, scale * (male ? 0.64 : 0.54)),
    shift(rib, torsoFront, scale * (male ? 0.46 : 0.36)),
    shift(waist, torsoFront, scale * (male ? 0.22 : 0.16)),
    shift(hip, torsoFront, scale * 0.18),
    shift(thigh, thighFront, scale * 0.38),
    shift(knee, thighFront, scale * 0.24),
    shift(shin, shinFront, scale * 0.2),
    shift(ankle, shinFront, scale * 0.12),
  ]
  const back = [
    shift(ankle, shinBack, scale * 0.12),
    shift(shin, shinBack, scale * 0.28),
    shift(knee, thighBack, scale * 0.22),
    shift(thigh, thighBack, scale * 0.34),
    shift(hip, torsoBack, scale * (male ? 0.5 : 0.56)),
    shift(waist, torsoBack, scale * 0.22),
    shift(rib, torsoBack, scale * (male ? 0.34 : 0.3)),
    shift(chest, torsoBack, scale * (male ? 0.36 : 0.32)),
    shift(shoulder, torsoBack, scale * (male ? 0.32 : 0.28)),
  ]
  const crown = {
    x: shoulder.x - facing * scale * 0.02,
    y: shoulder.y - scale * 0.1,
  }
  return { front, back, hip, shoulder, outline: [crown, ...front, ...back] }
}

function drawSideSilhouette(ctx: CanvasRenderingContext2D, figure: Figure) {
  const body = sideBodyPoints(figure)
  if (!body) return
  const { scale, palette, ghost, facing, gender } = figure
  const knee = sidePoint(figure.joints, figure.side, "Knee")
  const ankle = sidePoint(figure.joints, figure.side, "Ankle")

  traceSmooth(ctx, body.outline, true)
  paintVolume(
    ctx,
    palette.skin,
    palette.skinLight,
    palette.skinShadow,
    ghost,
    { x: body.shoulder.x - facing * scale * 0.3, y: body.shoulder.y },
    { x: body.hip.x + facing * scale * 0.4, y: body.hip.y + scale },
  )

  ctx.save()
  traceSmooth(ctx, body.outline, true)
  ctx.clip()

  const torsoFront = facingNormal(body.shoulder, body.hip, facing, "front")
  const torsoBack = facingNormal(body.shoulder, body.hip, facing, "back")
  const male = gender === "male"
  const jersey = [
    shift(body.shoulder, torsoBack, scale * 0.4),
    { x: body.shoulder.x - facing * scale * 0.04, y: body.shoulder.y - scale * 0.08 },
    shift(lerp(body.shoulder, body.hip, 0.18), torsoFront, scale * (male ? 0.62 : 0.52)),
    shift(lerp(body.shoulder, body.hip, 0.42), torsoFront, scale * (male ? 0.46 : 0.36)),
    shift(lerp(body.shoulder, body.hip, 0.66), torsoFront, scale * 0.26),
    shift(body.hip, torsoFront, scale * 0.24),
    { x: body.hip.x + facing * scale * 0.02, y: body.hip.y + scale * 0.16 },
    shift(body.hip, torsoBack, scale * (male ? 0.5 : 0.56)),
    shift(lerp(body.shoulder, body.hip, 0.64), torsoBack, scale * 0.28),
    shift(lerp(body.shoulder, body.hip, 0.22), torsoBack, scale * 0.38),
  ]
  traceSmooth(ctx, jersey, true)
  paintVolume(
    ctx,
    palette.jersey,
    palette.jerseyLight,
    palette.jerseyShadow,
    ghost,
    { x: body.shoulder.x - facing * scale * 0.4, y: body.shoulder.y },
    { x: body.shoulder.x + facing * scale * 0.46, y: body.hip.y },
  )

  if (knee) {
    const hem = lerp(body.hip, knee, 0.5)
    const thighFront = facingNormal(body.hip, knee, facing, "front")
    const thighBack = facingNormal(body.hip, knee, facing, "back")
    const shorts = [
      shift(body.hip, torsoFront, scale * 0.26),
      shift(lerp(body.hip, hem, 0.45), thighFront, scale * 0.38),
      shift(hem, thighFront, scale * 0.3),
      { x: hem.x, y: hem.y + scale * 0.03 },
      shift(hem, thighBack, scale * 0.28),
      shift(lerp(body.hip, hem, 0.45), thighBack, scale * 0.36),
      shift(body.hip, torsoBack, scale * (male ? 0.52 : 0.58)),
      { x: body.hip.x, y: body.hip.y - scale * 0.12 },
    ]
    traceSmooth(ctx, shorts, true)
    ctx.fillStyle = palette.bottoms
    ctx.fill()
  }

  if (!ghost && ankle) {
    ctx.strokeStyle = palette.skinShadow
    ctx.globalAlpha = 0.18
    ctx.lineWidth = Math.max(1.2, scale * 0.02)
    ctx.beginPath()
    ctx.moveTo(body.front[1].x, body.front[1].y)
    ctx.quadraticCurveTo(body.front[3].x, body.front[3].y, body.front[4].x, body.front[4].y)
    ctx.stroke()
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

function drawFrontFigure(ctx: CanvasRenderingContext2D, figure: Figure) {
  drawLeg(ctx, figure, "left")
  drawLeg(ctx, figure, "right")
  drawFrontShorts(ctx, figure)
  drawFrontJersey(ctx, figure)
  drawArm(ctx, figure, "left")
  drawArm(ctx, figure, "right")
  drawHead(ctx, figure)
}

function drawSideFigure(ctx: CanvasRenderingContext2D, figure: Figure) {
  drawArm(ctx, figure, figure.side)
  drawSideSilhouette(ctx, figure)
  drawShoe(
    ctx,
    sidePoint(figure.joints, figure.side, "Ankle"),
    sidePoint(figure.joints, figure.side, "Heel"),
    sidePoint(figure.joints, figure.side, "Foot"),
    figure,
  )
  drawArm(ctx, figure, figure.side, 0.28)
  drawHead(ctx, figure)
}

export function drawBuddyCharacter(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  style: BuddyStyle,
) {
  const gender = style.gender ?? "male"
  const picked = pickView(joints)
  const shoulderMid = midpoint(joints.leftShoulder, joints.rightShoulder)
  const hipMid = midpoint(joints.leftHip, joints.rightHip)
  if (!shoulderMid && !hipMid) return

  const shoulderWidth =
    joints.leftShoulder && joints.rightShoulder
      ? distance(joints.leftShoulder, joints.rightShoulder)
      : 0
  const torsoLength = shoulderMid && hipMid ? distance(shoulderMid, hipMid) : 90
  const scale = Math.max(
    32,
    Math.min(
      136,
      picked.view === "front"
        ? Math.max(shoulderWidth * 0.62, torsoLength * 0.96)
        : torsoLength * 1.02,
    ),
  )
  const ghost = style.variant === "ghost"
  const facing = picked.view === "side" ? facingFromJoints(joints, picked.side) : 1
  const base = {
    gender,
    view: picked.view,
    side: picked.side,
    facing,
    scale,
    ghost,
    tone: style.tone,
    palette: paletteFor(gender, ghost),
  }
  const figure: Figure = { ...base, joints: prepareJoints(joints, base) }

  ctx.save()
  ctx.globalAlpha = style.opacity
  ctx.lineJoin = "round"
  ctx.lineCap = "round"
  if (figure.view === "front") drawFrontFigure(ctx, figure)
  else drawSideFigure(ctx, figure)
  ctx.restore()
}
