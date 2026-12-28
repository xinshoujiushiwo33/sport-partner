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
  hair: string
  jersey: string
  bottoms: string
  shoe: string
  line: string
  face: string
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
      skin: "rgba(138, 220, 255, 0.55)",
      hair: "rgba(62, 198, 255, 0.7)",
      jersey: "rgba(62, 198, 255, 0.5)",
      bottoms: "rgba(32, 140, 210, 0.48)",
      shoe: "rgba(186, 236, 255, 0.62)",
      line: "rgba(186, 236, 255, 0.9)",
      face: "rgba(12, 48, 84, 0.8)",
    }
  }
  if (gender === "female") {
    return {
      skin: "#e0a888",
      hair: "#2a1c18",
      jersey: "#1f7a72",
      bottoms: "#1c2834",
      shoe: "#f3efe8",
      line: "#102033",
      face: "#2a1c18",
    }
  }
  return {
    skin: "#d9a07e",
    hair: "#1c1614",
    jersey: "#2d5274",
    bottoms: "#17202a",
    shoe: "#f3efe8",
    line: "#102033",
    face: "#241812",
  }
}

function metricsFor(figure: Figure): BodyMetrics {
  const male = figure.gender === "male"
  const scale = figure.scale
  return {
    shoulderHalf: male ? scale * 0.38 : scale * 0.32,
    chestHalf: male ? scale * 0.32 : scale * 0.27,
    waistHalf: male ? scale * 0.24 : scale * 0.19,
    hipHalf: male ? scale * 0.27 : scale * 0.31,
    upperArm: male ? scale * 0.145 : scale * 0.12,
    forearm: male ? scale * 0.118 : scale * 0.1,
    thigh: male ? scale * 0.17 : scale * 0.16,
    calf: male ? scale * 0.128 : scale * 0.118,
    neck: male ? scale * 0.1 : scale * 0.088,
    head: male ? scale * 0.22 : scale * 0.21,
  }
}

/**
 * Demo squat joints can place the knee on the hip line.
 * Drop the knee between hip and ankle so the thigh and shin stay readable.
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
  const drop = knee.y - hip.y
  const room = ankle ? Math.max(ankle.y - hip.y, scale * 1.05) : scale * 1.45
  const minDrop = Math.max(room * (view === "front" ? 0.5 : 0.48), scale * 0.46)
  if (drop >= minDrop) return knee
  const next = { x: knee.x, y: hip.y + minDrop }
  if (view === "front") {
    const outward = side === "left" ? -1 : 1
    next.x = (ankle?.x ?? knee.x) + outward * scale * 0.12
  } else {
    const ankleX = ankle?.x ?? knee.x
    const landmarkForward = (knee.x - ankleX) * facing
    next.x = ankleX + facing * Math.max(landmarkForward, scale * 0.22)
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

function facingFromJoints(joints: BuddyJoints, side: "left" | "right"): 1 | -1 {
  const shoulder = sidePoint(joints, side, "Shoulder")
  const heel = sidePoint(joints, side, "Heel")
  const foot = sidePoint(joints, side, "Foot")
  if (heel && foot && Math.abs(foot.x - heel.x) > 2) return foot.x >= heel.x ? 1 : -1
  if (joints.nose && shoulder) return joints.nose.x >= shoulder.x ? 1 : -1
  return 1
}

function strokeWidth(figure: Figure) {
  return Math.max(2.2, figure.scale * 0.028)
}

function traceChain(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  if (points.length === 2) {
    ctx.lineTo(points[1].x, points[1].y)
    return
  }
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2)
  }
  const last = points[points.length - 1]
  ctx.lineTo(last.x, last.y)
}

function strokeLimb(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  color: string,
) {
  if (points.length < 2) return
  ctx.save()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.strokeStyle = color
  ctx.lineWidth = width
  traceChain(ctx, points)
  ctx.stroke()
  ctx.restore()
}

/** One continuous limb. A single outline avoids rings at the elbow and knee. */
function drawLimb(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  fill: string,
  figure: Figure,
) {
  if (points.length < 2) return
  if (!figure.ghost) strokeLimb(ctx, points, width + strokeWidth(figure) * 2, figure.palette.line)
  strokeLimb(ctx, points, width, fill)
}

function fillShape(
  ctx: CanvasRenderingContext2D,
  figure: Figure,
  fill: string,
  trace: () => void,
) {
  ctx.save()
  trace()
  ctx.fillStyle = fill
  ctx.fill()
  if (!figure.ghost) {
    ctx.strokeStyle = figure.palette.line
    ctx.lineWidth = strokeWidth(figure)
    ctx.lineJoin = "round"
    ctx.stroke()
  }
  ctx.restore()
}

function drawHand(ctx: CanvasRenderingContext2D, elbow: Point, wrist: Point, figure: Figure) {
  const metrics = metricsFor(figure)
  const dx = wrist.x - elbow.x
  const dy = wrist.y - elbow.y
  const length = Math.hypot(dx, dy) || 1
  const tip = {
    x: wrist.x + (dx / length) * figure.scale * 0.08,
    y: wrist.y + (dy / length) * figure.scale * 0.08,
  }
  // Hand overlaps the wrist so it stays part of the arm.
  strokeLimb(ctx, [wrist, tip], metrics.forearm * 1.02, figure.palette.skin)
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
  let dirX: number = figure.facing
  let dirY = 0
  if (figure.view === "front") {
    const hipX =
      figure.joints.leftHip && figure.joints.rightHip
        ? (figure.joints.leftHip.x + figure.joints.rightHip.x) / 2
        : origin.x
    dirX = origin.x < hipX ? -0.35 : 0.35
  } else if (heel && foot) {
    const dx = foot.x - heel.x
    const dy = foot.y - heel.y
    const length = Math.hypot(dx, dy)
    if (length > 1) {
      dirX = dx / length
      dirY = dy / length
    }
  }
  const length = figure.scale * (figure.view === "front" ? 0.28 : 0.46)
  const heelPoint = {
    x: origin.x - dirX * length * 0.28,
    y: origin.y - figure.scale * 0.05,
  }
  const toePoint = {
    x: origin.x + dirX * length * 0.8,
    y: origin.y - figure.scale * 0.01 + dirY * figure.scale * 0.04,
  }
  // Shoe overlaps the ankle so the foot stays part of the leg.
  drawLimb(ctx, [heelPoint, toePoint], figure.scale * 0.15, figure.palette.shoe, figure)
}

function drawLeg(ctx: CanvasRenderingContext2D, figure: Figure, side: "left" | "right") {
  const hip = sidePoint(figure.joints, side, "Hip")
  const knee = sidePoint(figure.joints, side, "Knee")
  const ankle = sidePoint(figure.joints, side, "Ankle")
  if (!hip || !knee) return
  const metrics = metricsFor(figure)
  // One chain from hip through knee to ankle keeps the leg continuous.
  const root = { x: hip.x, y: hip.y - figure.scale * 0.06 }
  const footEnd = ankle
    ? { x: ankle.x, y: ankle.y + figure.scale * 0.04 }
    : null
  const points = ankle && footEnd
    ? [root, lerp(hip, knee, 0.5), knee, lerp(knee, ankle, 0.55), footEnd]
    : [root, lerp(hip, knee, 0.5), knee]
  drawLimb(ctx, points, metrics.thigh * 1.85, figure.palette.skin, figure)
  if (ankle) {
    drawShoe(ctx, ankle, sidePoint(figure.joints, side, "Heel"), sidePoint(figure.joints, side, "Foot"), figure)
  }
}

function drawArm(ctx: CanvasRenderingContext2D, figure: Figure, side: "left" | "right") {
  const shoulder = sidePoint(figure.joints, side, "Shoulder")
  const elbow = sidePoint(figure.joints, side, "Elbow")
  const wrist = sidePoint(figure.joints, side, "Wrist")
  if (!shoulder || !elbow) return
  const metrics = metricsFor(figure)
  const chest = midpoint(figure.joints.leftShoulder, figure.joints.rightShoulder)
  // Start inside the chest so the upper arm grows out of the shirt.
  const root = chest
    ? lerp(shoulder, { x: chest.x, y: shoulder.y + figure.scale * 0.16 }, 0.55)
    : lerp(shoulder, elbow, -0.08)
  const points = wrist
    ? [root, shoulder, lerp(shoulder, elbow, 0.5), elbow, lerp(elbow, wrist, 0.55), wrist]
    : [root, shoulder, lerp(shoulder, elbow, 0.5), elbow]
  drawLimb(ctx, points, metrics.upperArm * 1.85, figure.palette.skin, figure)
  if (wrist) drawHand(ctx, elbow, wrist, figure)
}

function frontFrame(figure: Figure) {
  const leftShoulder = figure.joints.leftShoulder ?? figure.joints.rightShoulder
  const rightShoulder = figure.joints.rightShoulder ?? figure.joints.leftShoulder
  const leftHip = figure.joints.leftHip ?? figure.joints.rightHip
  const rightHip = figure.joints.rightHip ?? figure.joints.leftHip
  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) return null
  const metrics = metricsFor(figure)
  const leftX = Math.min(leftShoulder.x, rightShoulder.x)
  const rightX = Math.max(leftShoulder.x, rightShoulder.x)
  const shoulderY = (leftShoulder.y + rightShoulder.y) / 2
  const hipY = (leftHip.y + rightHip.y) / 2
  const cx = (leftX + rightX) / 2
  const hipCx = (leftHip.x + rightHip.x) / 2
  const jointHalf = (rightX - leftX) / 2
  const armRadius = metrics.upperArm * 0.95
  // Shirt shoulders reach into the arms so the join stays covered while the pose moves.
  const shoulderHalf = Math.max(jointHalf + armRadius * 0.42, metrics.shoulderHalf)
  const torso = Math.max(hipY - shoulderY, figure.scale * 0.72)
  // Keep the shirt from stretching into a long slab when the squat drops the hips.
  const shirt = Math.min(torso, figure.scale * 1.18)
  return {
    cx,
    hipCx,
    shoulderY,
    hipY,
    shoulderHalf,
    chestHalf: Math.max(metrics.chestHalf, shoulderHalf * 0.8),
    waistHalf: Math.min(metrics.waistHalf, shoulderHalf * 0.62),
    hipHalf: metrics.hipHalf,
    chestY: shoulderY + shirt * 0.3,
    waistY: shoulderY + shirt * 0.62,
    // Hem overlaps the shorts so the waist does not open into a gap.
    hemY: shoulderY + shirt + figure.scale * 0.1,
  }
}

function traceFrontTorso(ctx: CanvasRenderingContext2D, figure: Figure) {
  const frame = frontFrame(figure)
  if (!frame) return false
  const { cx, hipCx, shoulderY, shoulderHalf, chestHalf, waistHalf, hipHalf, chestY, waistY, hemY } = frame
  const neck = metricsFor(figure).neck
  const shoulderDrop = figure.scale * 0.1
  ctx.beginPath()
  ctx.moveTo(cx - neck * 1.05, shoulderY + figure.scale * 0.01)
  ctx.quadraticCurveTo(
    cx - shoulderHalf * 0.42,
    shoulderY - figure.scale * 0.05,
    cx - shoulderHalf * 0.78,
    shoulderY + figure.scale * 0.01,
  )
  ctx.quadraticCurveTo(
    cx - shoulderHalf * 1.02,
    shoulderY + shoulderDrop * 0.35,
    cx - shoulderHalf * 0.9,
    shoulderY + shoulderDrop,
  )
  ctx.quadraticCurveTo(cx - chestHalf * 1.02, chestY, cx - waistHalf * 1.02, waistY)
  // Hem stays under the shoulders. A deep squat must not stretch the shirt down to the hips.
  ctx.quadraticCurveTo(
    cx - waistHalf * 0.96,
    (waistY + hemY) / 2,
    hipCx - hipHalf * 1.02,
    hemY,
  )
  ctx.quadraticCurveTo(hipCx, hemY + figure.scale * 0.03, hipCx + hipHalf * 1.02, hemY)
  ctx.quadraticCurveTo(
    cx + waistHalf * 0.96,
    (waistY + hemY) / 2,
    cx + waistHalf * 1.02,
    waistY,
  )
  ctx.quadraticCurveTo(cx + chestHalf * 1.02, chestY, cx + shoulderHalf * 0.9, shoulderY + shoulderDrop)
  ctx.quadraticCurveTo(
    cx + shoulderHalf * 1.02,
    shoulderY + shoulderDrop * 0.35,
    cx + shoulderHalf * 0.78,
    shoulderY + figure.scale * 0.01,
  )
  ctx.quadraticCurveTo(
    cx + shoulderHalf * 0.42,
    shoulderY - figure.scale * 0.05,
    cx + neck * 1.05,
    shoulderY + figure.scale * 0.01,
  )
  ctx.quadraticCurveTo(cx, shoulderY + figure.scale * 0.08, cx - neck * 1.05, shoulderY + figure.scale * 0.01)
  ctx.closePath()
  return true
}

function drawFrontShorts(ctx: CanvasRenderingContext2D, figure: Figure) {
  const leftHip = figure.joints.leftHip ?? figure.joints.rightHip
  const rightHip = figure.joints.rightHip ?? figure.joints.leftHip
  const leftKnee = figure.joints.leftKnee
  const rightKnee = figure.joints.rightKnee
  if (!leftHip || !rightHip) return
  const metrics = metricsFor(figure)
  const hipY = (leftHip.y + rightHip.y) / 2
  const midX = (leftHip.x + rightHip.x) / 2
  const frame = frontFrame(figure)
  const waistY = frame ? frame.hemY - figure.scale * 0.12 : hipY
  const leftHem = leftKnee ? lerp({ x: leftHip.x, y: Math.max(leftHip.y, waistY) }, leftKnee, 0.42) : { x: leftHip.x, y: hipY + figure.scale * 0.28 }
  const rightHem = rightKnee ? lerp({ x: rightHip.x, y: Math.max(rightHip.y, waistY) }, rightKnee, 0.42) : { x: rightHip.x, y: hipY + figure.scale * 0.28 }
  const leftOuter = leftHem.x - metrics.thigh * 0.78
  const rightOuter = rightHem.x + metrics.thigh * 0.78
  const crotchY = Math.max(leftHem.y, rightHem.y) - figure.scale * 0.02

  // One shorts shape: waist under the shirt, then both legs, so the garment stays continuous.
  if (leftKnee) {
    strokeLimb(ctx, [{ x: leftHip.x, y: waistY + figure.scale * 0.04 }, leftHem], metrics.thigh * 1.7, figure.palette.bottoms)
  }
  if (rightKnee) {
    strokeLimb(ctx, [{ x: rightHip.x, y: waistY + figure.scale * 0.04 }, rightHem], metrics.thigh * 1.7, figure.palette.bottoms)
  }

  fillShape(ctx, figure, figure.palette.bottoms, () => {
    ctx.beginPath()
    ctx.moveTo(midX - metrics.hipHalf * 0.92, waistY)
    ctx.quadraticCurveTo(midX, waistY - figure.scale * 0.03, midX + metrics.hipHalf * 0.92, waistY)
    ctx.quadraticCurveTo(rightOuter, (waistY + rightHem.y) / 2, rightOuter, rightHem.y)
    ctx.quadraticCurveTo(rightHem.x, rightHem.y + figure.scale * 0.045, rightHem.x - metrics.thigh * 0.28, rightHem.y)
    ctx.quadraticCurveTo(midX + metrics.thigh * 0.15, crotchY, midX, crotchY + figure.scale * 0.02)
    ctx.quadraticCurveTo(midX - metrics.thigh * 0.15, crotchY, leftHem.x + metrics.thigh * 0.28, leftHem.y)
    ctx.quadraticCurveTo(leftHem.x, leftHem.y + figure.scale * 0.045, leftOuter, leftHem.y)
    ctx.quadraticCurveTo(leftOuter, (waistY + leftHem.y) / 2, midX - metrics.hipHalf * 0.92, waistY)
    ctx.closePath()
  })
}

function drawSleeve(ctx: CanvasRenderingContext2D, figure: Figure, side: "left" | "right") {
  const shoulder = sidePoint(figure.joints, side, "Shoulder")
  const elbow = sidePoint(figure.joints, side, "Elbow")
  if (!shoulder || !elbow) return
  const metrics = metricsFor(figure)
  const chest = midpoint(figure.joints.leftShoulder, figure.joints.rightShoulder)
  const root = chest
    ? lerp(shoulder, { x: chest.x, y: shoulder.y + figure.scale * 0.1 }, 0.34)
    : shoulder
  const hem = lerp(shoulder, elbow, 0.42)
  // Wider than the outlined arm so the shoulder stroke stays under the sleeve.
  const sleeveWidth = metrics.upperArm * 1.85 + strokeWidth(figure) * 2 + 1.5
  strokeLimb(ctx, [root, shoulder, hem], sleeveWidth, figure.palette.jersey)
}

function drawFrontJersey(ctx: CanvasRenderingContext2D, figure: Figure) {
  if (!frontFrame(figure)) return
  fillShape(ctx, figure, figure.palette.jersey, () => {
    traceFrontTorso(ctx, figure)
  })
  // Sleeves cover the arm roots after the torso, so the shoulder is not a separate ring.
  drawSleeve(ctx, figure, "left")
  drawSleeve(ctx, figure, "right")
}

function headAnchor(figure: Figure): Point | null {
  const shoulderMid = midpoint(figure.joints.leftShoulder, figure.joints.rightShoulder)
  const metrics = metricsFor(figure)
  if (figure.view === "side" && shoulderMid) {
    // Keep the head over the shoulder. Placing it on the nose stretches the neck
    // forward and makes that neck read as a second arm.
    return {
      x: shoulderMid.x + figure.facing * figure.scale * 0.03,
      y: shoulderMid.y - metrics.head * 0.96,
    }
  }
  if (shoulderMid) {
    return {
      x: figure.joints.nose?.x ?? shoulderMid.x,
      y: shoulderMid.y - metrics.head * 0.9,
    }
  }
  if (figure.joints.nose) return { x: figure.joints.nose.x, y: figure.joints.nose.y + figure.scale * 0.08 }
  return null
}

function drawNeck(ctx: CanvasRenderingContext2D, figure: Figure) {
  const head = headAnchor(figure)
  const shoulderMid = midpoint(figure.joints.leftShoulder, figure.joints.rightShoulder)
  if (!head || !shoulderMid) return
  const metrics = metricsFor(figure)
  // Neck overlaps the jaw and the collar so neither outline closes into a ring.
  strokeLimb(
    ctx,
    [
      { x: shoulderMid.x, y: shoulderMid.y + figure.scale * 0.12 },
      { x: head.x, y: head.y + metrics.head * 0.98 },
    ],
    // Round caps extend past the endpoint, so keep the neck below the mouth.
    metrics.neck * 1.85,
    figure.palette.skin,
  )
}

function traceHead(ctx: CanvasRenderingContext2D, figure: Figure, radius: number) {
  ctx.beginPath()
  if (figure.view === "side") {
    ctx.moveTo(-radius * 0.42, -radius * 0.15)
    ctx.quadraticCurveTo(-radius * 0.5, radius * 0.35, -radius * 0.18, radius * 0.78)
    ctx.quadraticCurveTo(radius * 0.08, radius * 1.02, radius * 0.28, radius * 0.72)
    ctx.quadraticCurveTo(radius * 0.46, radius * 0.42, radius * 0.34, radius * 0.18)
    ctx.quadraticCurveTo(radius * 0.58, radius * 0.08, radius * 0.42, -radius * 0.08)
    ctx.quadraticCurveTo(radius * 0.28, -radius * 0.55, -radius * 0.05, -radius * 0.72)
    ctx.quadraticCurveTo(-radius * 0.38, -radius * 0.62, -radius * 0.42, -radius * 0.15)
  } else {
    ctx.moveTo(-radius * 0.52, -radius * 0.08)
    ctx.quadraticCurveTo(-radius * 0.56, radius * 0.42, -radius * 0.28, radius * 0.82)
    ctx.quadraticCurveTo(0, radius * 1.02, radius * 0.28, radius * 0.82)
    ctx.quadraticCurveTo(radius * 0.56, radius * 0.42, radius * 0.52, -radius * 0.08)
    ctx.quadraticCurveTo(radius * 0.4, -radius * 0.72, 0, -radius * 0.78)
    ctx.quadraticCurveTo(-radius * 0.4, -radius * 0.72, -radius * 0.52, -radius * 0.08)
  }
  ctx.closePath()
}

/** Open at the jaw so the head outline does not close into a ring above the neck. */
function traceHeadOutline(ctx: CanvasRenderingContext2D, figure: Figure, radius: number) {
  ctx.beginPath()
  if (figure.view === "side") {
    ctx.moveTo(-radius * 0.18, radius * 0.78)
    ctx.quadraticCurveTo(-radius * 0.5, radius * 0.35, -radius * 0.42, -radius * 0.15)
    ctx.quadraticCurveTo(-radius * 0.38, -radius * 0.62, -radius * 0.05, -radius * 0.72)
    ctx.quadraticCurveTo(radius * 0.28, -radius * 0.55, radius * 0.42, -radius * 0.08)
    ctx.quadraticCurveTo(radius * 0.58, radius * 0.08, radius * 0.34, radius * 0.18)
    ctx.quadraticCurveTo(radius * 0.46, radius * 0.42, radius * 0.28, radius * 0.72)
  } else {
    ctx.moveTo(-radius * 0.34, radius * 0.7)
    ctx.quadraticCurveTo(-radius * 0.56, radius * 0.42, -radius * 0.52, -radius * 0.08)
    ctx.quadraticCurveTo(-radius * 0.4, -radius * 0.72, 0, -radius * 0.78)
    ctx.quadraticCurveTo(radius * 0.4, -radius * 0.72, radius * 0.52, -radius * 0.08)
    ctx.quadraticCurveTo(radius * 0.56, radius * 0.42, radius * 0.34, radius * 0.7)
  }
}

function drawHead(ctx: CanvasRenderingContext2D, figure: Figure) {
  const head = headAnchor(figure)
  if (!head) return
  const metrics = metricsFor(figure)
  const radius = metrics.head
  drawNeck(ctx, figure)

  ctx.save()
  ctx.translate(head.x, head.y)
  if (figure.view === "side") ctx.scale(figure.facing, 1)

  if (figure.gender === "female") {
    ctx.save()
    ctx.fillStyle = figure.palette.hair
    ctx.beginPath()
    if (figure.view === "side") {
      ctx.ellipse(-radius * 0.08, radius * 0.08, radius * 0.62, radius * 0.78, 0, 0, Math.PI * 2)
    } else {
      ctx.ellipse(0, radius * 0.06, radius * 0.62, radius * 0.78, 0, 0, Math.PI * 2)
    }
    ctx.fill()
    ctx.restore()
  }

  ctx.save()
  traceHead(ctx, figure, radius)
  ctx.fillStyle = figure.palette.skin
  ctx.fill()
  if (!figure.ghost) {
    ctx.strokeStyle = figure.palette.line
    ctx.lineWidth = strokeWidth(figure)
    ctx.lineJoin = "round"
    ctx.lineCap = "round"
    traceHeadOutline(ctx, figure, radius)
    ctx.stroke()
  }
  ctx.restore()

  fillShape(ctx, figure, figure.palette.hair, () => {
    ctx.beginPath()
    if (figure.view === "side") {
      ctx.moveTo(-radius * 0.46, -radius * 0.02)
      ctx.quadraticCurveTo(-radius * 0.4, -radius * 0.7, radius * 0.02, -radius * 0.78)
      ctx.quadraticCurveTo(radius * 0.34, -radius * 0.7, radius * 0.28, -radius * 0.22)
      ctx.quadraticCurveTo(radius * 0.02, -radius * 0.42, -radius * 0.46, -radius * 0.02)
    } else {
      ctx.moveTo(-radius * 0.54, -radius * 0.02)
      ctx.quadraticCurveTo(-radius * 0.46, -radius * 0.78, 0, -radius * 0.84)
      ctx.quadraticCurveTo(radius * 0.46, -radius * 0.78, radius * 0.54, -radius * 0.02)
      ctx.quadraticCurveTo(radius * 0.2, -radius * 0.28, 0, -radius * 0.22)
      ctx.quadraticCurveTo(-radius * 0.2, -radius * 0.28, -radius * 0.54, -radius * 0.02)
    }
    ctx.closePath()
  })

  if (!figure.ghost) drawFace(ctx, figure, radius)
  ctx.restore()
  // Neck covers the open jaw so the head stays joined to the body.
  drawNeck(ctx, figure)
}

function drawFace(ctx: CanvasRenderingContext2D, figure: Figure, radius: number) {
  const eyes = figure.view === "front" ? [-radius * 0.18, radius * 0.18] : [radius * 0.2]
  ctx.fillStyle = figure.palette.face
  ctx.strokeStyle = figure.palette.face
  ctx.lineCap = "round"
  for (const eyeX of eyes) {
    ctx.beginPath()
    ctx.ellipse(eyeX, radius * 0.02, radius * 0.055, radius * 0.07, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = Math.max(1.6, radius * 0.07)
    ctx.beginPath()
    ctx.moveTo(eyeX - radius * 0.12, -radius * 0.12)
    ctx.lineTo(eyeX + radius * 0.12, -radius * 0.16)
    ctx.stroke()
  }

  ctx.lineWidth = Math.max(1.4, radius * 0.05)
  ctx.beginPath()
  if (figure.view === "front") {
    ctx.moveTo(0, radius * 0.16)
    ctx.lineTo(radius * 0.02, radius * 0.32)
  } else {
    ctx.moveTo(radius * 0.34, radius * 0.08)
    ctx.lineTo(radius * 0.46, radius * 0.22)
  }
  ctx.stroke()

  ctx.beginPath()
  const mouthY = radius * 0.52
  const mouthX = figure.view === "front" ? 0 : radius * 0.22
  if (figure.tone === "error" || figure.tone === "warning") {
    ctx.moveTo(mouthX - radius * 0.12, mouthY + radius * 0.04)
    ctx.quadraticCurveTo(mouthX, mouthY - radius * 0.02, mouthX + radius * 0.12, mouthY + radius * 0.04)
  } else {
    ctx.moveTo(mouthX - radius * 0.12, mouthY)
    ctx.quadraticCurveTo(mouthX, mouthY + radius * 0.06, mouthX + radius * 0.12, mouthY)
  }
  ctx.stroke()
}

function sideOffset(
  point: Point,
  from: Point,
  to: Point,
  facing: 1 | -1,
  amount: number,
  side: "front" | "back",
): Point {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy) || 1
  let nx = -dy / length
  let ny = dx / length
  if (nx * facing < 0) {
    nx = -nx
    ny = -ny
  }
  if (side === "back") {
    nx = -nx
    ny = -ny
  }
  return { x: point.x + nx * amount, y: point.y + ny * amount }
}

function sideOutline(figure: Figure): Point[] | null {
  const shoulder = sidePoint(figure.joints, figure.side, "Shoulder") ?? midpoint(figure.joints.leftShoulder, figure.joints.rightShoulder)
  const hip = sidePoint(figure.joints, figure.side, "Hip") ?? midpoint(figure.joints.leftHip, figure.joints.rightHip)
  const knee = sidePoint(figure.joints, figure.side, "Knee")
  const ankle = sidePoint(figure.joints, figure.side, "Ankle")
  if (!shoulder || !hip || !knee || !ankle) return null
  const metrics = metricsFor(figure)
  const facing = figure.facing
  const male = figure.gender === "male"
  const chest = lerp(shoulder, hip, 0.28)
  const waist = lerp(shoulder, hip, 0.64)
  const thigh = lerp(hip, knee, 0.42)
  const shin = lerp(knee, ankle, 0.45)
  const front = (point: Point, from: Point, to: Point, amount: number) =>
    sideOffset(point, from, to, facing, amount, "front")
  const back = (point: Point, from: Point, to: Point, amount: number) =>
    sideOffset(point, from, to, facing, amount, "back")

  const frontEdge = [
    { x: shoulder.x + facing * metrics.neck * 0.3, y: shoulder.y - figure.scale * 0.12 },
    front(shoulder, shoulder, hip, figure.scale * 0.18),
    front(chest, shoulder, hip, male ? figure.scale * 0.34 : figure.scale * 0.32),
    front(waist, shoulder, hip, male ? figure.scale * 0.18 : figure.scale * 0.14),
    front(hip, shoulder, hip, figure.scale * 0.14),
    front(thigh, hip, knee, metrics.thigh * 1.08),
    front(knee, hip, knee, metrics.calf * 0.9),
    front(shin, knee, ankle, metrics.calf * 0.86),
    front(ankle, knee, ankle, metrics.calf * 0.55),
  ]
  const backEdge = [
    back(ankle, knee, ankle, metrics.calf * 0.62),
    back(shin, knee, ankle, metrics.calf * 1.12),
    back(knee, hip, knee, metrics.calf * 0.88),
    back(thigh, hip, knee, metrics.thigh * 1.18),
    back(hip, shoulder, hip, male ? figure.scale * 0.3 : figure.scale * 0.34),
    back(waist, shoulder, hip, figure.scale * 0.2),
    back(chest, shoulder, hip, figure.scale * 0.22),
    back(shoulder, shoulder, hip, figure.scale * 0.18),
    { x: shoulder.x - facing * metrics.neck * 0.4, y: shoulder.y - figure.scale * 0.1 },
  ]
  return [...frontEdge, ...backEdge]
}

function tracePoints(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    ctx.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2)
  }
  const last = points[points.length - 1]
  ctx.lineTo(last.x, last.y)
  ctx.closePath()
}

function drawSideBody(ctx: CanvasRenderingContext2D, figure: Figure) {
  const outline = sideOutline(figure)
  const shoulder = sidePoint(figure.joints, figure.side, "Shoulder")
  const hip = sidePoint(figure.joints, figure.side, "Hip")
  const knee = sidePoint(figure.joints, figure.side, "Knee")
  if (!outline || !shoulder || !hip || !knee) return

  fillShape(ctx, figure, figure.palette.skin, () => tracePoints(ctx, outline))

  ctx.save()
  tracePoints(ctx, outline)
  ctx.clip()

  const torso = Math.max(hip.y - shoulder.y, figure.scale * 0.72)
  const shirt = Math.min(torso, figure.scale * 1.18)
  const jerseyBottom = { x: hip.x, y: shoulder.y + shirt }
  const left = Math.min(shoulder.x, hip.x, knee.x) - figure.scale * 1.4
  const right = Math.max(shoulder.x, hip.x, knee.x) + figure.scale * 1.4
  ctx.fillStyle = figure.palette.jersey
  ctx.fillRect(left, shoulder.y - figure.scale * 0.25, right - left, jerseyBottom.y - shoulder.y + figure.scale * 0.3)

  const shortsTop = { x: hip.x, y: jerseyBottom.y - figure.scale * 0.04 }
  const shortsBottom = lerp(hip, knee, 0.42)
  ctx.fillStyle = figure.palette.bottoms
  ctx.fillRect(left, shortsTop.y, right - left, Math.max(8, shortsBottom.y - shortsTop.y))
  ctx.restore()

  // Redraw the outline so clothing fills stay inside one continuous body.
  if (!figure.ghost) {
    ctx.save()
    tracePoints(ctx, outline)
    ctx.strokeStyle = figure.palette.line
    ctx.lineWidth = strokeWidth(figure)
    ctx.lineJoin = "round"
    ctx.stroke()
    ctx.restore()
  }

  drawShoe(
    ctx,
    sidePoint(figure.joints, figure.side, "Ankle"),
    sidePoint(figure.joints, figure.side, "Heel"),
    sidePoint(figure.joints, figure.side, "Foot"),
    figure,
  )
}

function drawSideArm(ctx: CanvasRenderingContext2D, figure: Figure) {
  const shoulder = sidePoint(figure.joints, figure.side, "Shoulder")
  const elbow = sidePoint(figure.joints, figure.side, "Elbow")
  const wrist = sidePoint(figure.joints, figure.side, "Wrist")
  if (!shoulder || !elbow) return
  const metrics = metricsFor(figure)
  const raised = elbow.y < shoulder.y + figure.scale * 0.02
  const root = {
    x: shoulder.x + figure.facing * figure.scale * 0.02,
    y: shoulder.y + figure.scale * 0.08,
  }
  // Side squat elbows sit almost on the shoulder. Drop the drawn elbow so the bend stays readable.
  const elbowPoint = raised
    ? { x: elbow.x, y: elbow.y }
    : {
        x: shoulder.x + figure.facing * Math.max((elbow.x - shoulder.x) * figure.facing, figure.scale * 0.2),
        y: Math.max(elbow.y, shoulder.y + figure.scale * 0.28),
      }
  const wristPoint = wrist ? { x: wrist.x, y: wrist.y } : null
  const points = wristPoint
    ? [root, lerp(root, elbowPoint, 0.5), elbowPoint, lerp(elbowPoint, wristPoint, 0.55), wristPoint]
    : [root, elbowPoint]
  drawLimb(ctx, points, metrics.upperArm * 1.28, figure.palette.skin, figure)
  strokeLimb(
    ctx,
    [root, lerp(root, elbowPoint, raised ? 0.32 : 0.55)],
    metrics.upperArm * 1.16,
    figure.palette.jersey,
  )
  if (wristPoint) {
    strokeLimb(
      ctx,
      [
        wristPoint,
        {
          x: wristPoint.x + (wristPoint.x - elbowPoint.x) * 0.16,
          y: wristPoint.y + (wristPoint.y - elbowPoint.y) * 0.16,
        },
      ],
      metrics.forearm * 1.05,
      figure.palette.skin,
    )
  }
}

function drawSideShoulder(ctx: CanvasRenderingContext2D, figure: Figure) {
  const shoulder = sidePoint(figure.joints, figure.side, "Shoulder")
  if (!shoulder) return
  const metrics = metricsFor(figure)
  // Jersey cap covers the arm root so the sleeve grows out of the shirt.
  ctx.save()
  ctx.fillStyle = figure.palette.jersey
  ctx.beginPath()
  ctx.ellipse(
    shoulder.x,
    shoulder.y + figure.scale * 0.03,
    metrics.upperArm * 0.95,
    metrics.upperArm * 0.82,
    0,
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.restore()
}

function drawFrontFigure(ctx: CanvasRenderingContext2D, figure: Figure) {
  drawLeg(ctx, figure, "left")
  drawLeg(ctx, figure, "right")
  drawFrontShorts(ctx, figure)
  drawArm(ctx, figure, "left")
  drawArm(ctx, figure, "right")
  drawFrontJersey(ctx, figure)
  drawHead(ctx, figure)
}

function drawSideCollar(ctx: CanvasRenderingContext2D, figure: Figure) {
  const head = headAnchor(figure)
  const shoulder = sidePoint(figure.joints, figure.side, "Shoulder")
  if (!head || !shoulder) return
  const metrics = metricsFor(figure)
  // Wider than the neck, but kept low so the round cap stays under the mouth.
  const radius = metrics.head
  // Round caps rise by half the stroke width, so aim the endpoint below the chin.
  const half = metrics.neck * 1.1
  strokeLimb(
    ctx,
    [
      { x: shoulder.x, y: shoulder.y + figure.scale * 0.14 },
      { x: shoulder.x, y: head.y + radius * 0.95 + half },
    ],
    metrics.neck * 2.2,
    figure.palette.skin,
  )
}

function drawSideFigure(ctx: CanvasRenderingContext2D, figure: Figure) {
  drawSideBody(ctx, figure)
  drawSideArm(ctx, figure)
  // Shoulder cap covers the arm root after the arm outline is drawn.
  drawSideShoulder(ctx, figure)
  // Neck covers the arm root so the join does not read as a collar ring.
  drawNeck(ctx, figure)
  // Head last so a raised arm does not hide the face.
  drawHead(ctx, figure)
  drawSideCollar(ctx, figure)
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
        ? Math.max(shoulderWidth * 0.62, torsoLength * 0.98)
        : torsoLength * 1.04,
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
