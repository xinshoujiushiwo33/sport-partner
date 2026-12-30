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

type ExerciseAnim = "squat" | "press"
type ViewName = "front" | "side"

/** Blender-rendered frame count per gender/view/exercise (amount 0→1). */
export const BUDDY_ANIM_FRAMES = 24

type SpriteMetrics = {
  footY: number
  centerX: number
  headTop: number
  bodyHeight: number
}

type LoadedSprite = {
  image: HTMLImageElement
  metrics: SpriteMetrics | null
}

// The reference overlay and the character can briefly use different sequences.
const MAX_CACHED_SEQUENCES = 2
const sprites = new Map<string, LoadedSprite>()
const cachedSequences = new Set<string>()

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

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function pickView(joints: BuddyJoints): { view: ViewName; side: "left" | "right" } {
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

function facingFromJoints(joints: BuddyJoints, side: "left" | "right"): 1 | -1 {
  const shoulder = side === "left" ? joints.leftShoulder : joints.rightShoulder
  const heel = side === "left" ? joints.leftHeel : joints.rightHeel
  const foot = side === "left" ? joints.leftFoot : joints.rightFoot
  if (heel && foot && Math.abs(foot.x - heel.x) > 2) return foot.x >= heel.x ? 1 : -1
  if (joints.nose && shoulder) return joints.nose.x >= shoulder.x ? 1 : -1
  return 1
}

function animDir(gender: BuddyGender, view: ViewName, exercise: ExerciseAnim) {
  return `${gender}-${view}-${exercise}`
}

function animFrameKey(gender: BuddyGender, view: ViewName, exercise: ExerciseAnim, frame: number) {
  return `${animDir(gender, view, exercise)}/${String(frame).padStart(2, "0")}`
}

function frameIndex(amount: number) {
  return clamp(Math.floor(amount * (BUDDY_ANIM_FRAMES - 0.001)), 0, BUDDY_ANIM_FRAMES - 1)
}

function measureSprite(image: HTMLImageElement): SpriteMetrics | null {
  const canvas = document.createElement("canvas")
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let minX = width
  let maxX = 0
  let minY = height
  let maxY = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 24) continue
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
    }
  }
  if (maxY <= minY) return null

  // Feet sit on the lowest opaque band. Use that band's center so side views stay planted.
  let footMin = width
  let footMax = 0
  const footBand = Math.max(minY, maxY - Math.round((maxY - minY) * 0.06))
  for (let y = footBand; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 24) continue
      if (x < footMin) footMin = x
      if (x > footMax) footMax = x
    }
  }
  const centerX = footMax >= footMin ? (footMin + footMax) / 2 : (minX + maxX) / 2

  // Raised hands sit above the hair. The head top is the first wide opaque row near the body center.
  const half = Math.max(18, (maxX - minX) * 0.16)
  let headTop = minY
  for (let y = minY; y <= maxY; y += 1) {
    let count = 0
    const x0 = Math.max(0, Math.floor(centerX - half))
    const x1 = Math.min(width - 1, Math.ceil(centerX + half))
    for (let x = x0; x <= x1; x += 1) {
      if (data[(y * width + x) * 4 + 3] >= 24) count += 1
    }
    if (count > (x1 - x0) * 0.28) {
      headTop = y
      break
    }
  }

  canvas.width = 0
  canvas.height = 0
  return {
    footY: maxY,
    centerX,
    headTop,
    bodyHeight: Math.max(1, maxY - headTop),
  }
}

let ghostCanvas: HTMLCanvasElement | null = null
let ghostImage: HTMLImageElement | null = null

function tintGhost(image: HTMLImageElement): HTMLCanvasElement | null {
  if (ghostCanvas && ghostImage === image) return ghostCanvas
  const canvas = ghostCanvas ?? document.createElement("canvas")
  // Resizing clears the previous frame and resets the drawing state.
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  ctx.globalCompositeOperation = "source-atop"
  ctx.fillStyle = "rgba(62, 198, 255, 0.82)"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ghostCanvas = canvas
  ghostImage = image
  return canvas
}

function releaseSequence(dir: string) {
  for (let frame = 0; frame < BUDDY_ANIM_FRAMES; frame += 1) {
    const key = `${dir}/${String(frame).padStart(2, "0")}`
    const sprite = sprites.get(key)
    if (!sprite) continue
    sprite.image.onload = null
    if (ghostImage === sprite.image) ghostImage = null
    sprite.image.removeAttribute("src")
    sprites.delete(key)
  }
  cachedSequences.delete(dir)
}

function ensureSprites(
  gender: BuddyGender,
  view: ViewName,
  exercise: ExerciseAnim,
  amount: number,
) {
  if (typeof window === "undefined") return
  const dir = animDir(gender, view, exercise)
  if (cachedSequences.has(dir)) {
    cachedSequences.delete(dir)
    cachedSequences.add(dir)
    return
  }
  while (cachedSequences.size >= MAX_CACHED_SEQUENCES) {
    const oldest = cachedSequences.values().next().value
    if (oldest === undefined) break
    releaseSequence(oldest)
  }
  cachedSequences.add(dir)
  const first = frameIndex(amount)
  const order = [first]
  for (let frame = 0; frame < BUDDY_ANIM_FRAMES; frame += 1) {
    if (frame !== first) order.push(frame)
  }
  for (const frame of order) {
    const key = animFrameKey(gender, view, exercise, frame)
    const image = new Image()
    const sprite: LoadedSprite = { image, metrics: null }
    sprites.set(key, sprite)
    image.onload = () => {
      sprite.metrics = measureSprite(image)
    }
    if (frame === first) image.fetchPriority = "high"
    image.src = `/characters/anim/${dir}/${String(frame).padStart(2, "0")}.png`
  }
}

function readySprite(gender: BuddyGender, view: ViewName, exercise: ExerciseAnim, frame: number) {
  const sprite = sprites.get(animFrameKey(gender, view, exercise, frame))
  if (!sprite?.image.complete || !sprite.metrics || sprite.image.naturalWidth === 0) return null
  return sprite
}

function readyAnimSprite(
  gender: BuddyGender,
  view: ViewName,
  exercise: ExerciseAnim,
  amount: number,
) {
  const preferred = frameIndex(amount)
  for (let offset = 0; offset < BUDDY_ANIM_FRAMES; offset += 1) {
    const lower = preferred - offset
    const upper = preferred + offset
    if (lower >= 0) {
      const sprite = readySprite(gender, view, exercise, lower)
      if (sprite) return sprite
    }
    if (offset > 0 && upper < BUDDY_ANIM_FRAMES) {
      const sprite = readySprite(gender, view, exercise, upper)
      if (sprite) return sprite
    }
  }
  return null
}

function isPressPose(joints: BuddyJoints) {
  const shoulder = midpoint(joints.leftShoulder, joints.rightShoulder)
  const wrist = midpoint(joints.leftWrist, joints.rightWrist)
  const hip = midpoint(joints.leftHip, joints.rightHip)
  if (!shoulder || !wrist || !hip) return false
  const torso = Math.max(24, hip.y - shoulder.y)
  // Side-squat wrists stay in front of the hips, but they remain well below the shoulders.
  // Press wrists start beside the shoulders and then rise overhead.
  return wrist.y < shoulder.y + torso * 0.2
}

function squatDepth(joints: BuddyJoints) {
  const hip = midpoint(joints.leftHip, joints.rightHip)
  const ankle = midpoint(joints.leftAnkle, joints.rightAnkle)
  const shoulder = midpoint(joints.leftShoulder, joints.rightShoulder)
  if (!hip || !ankle || !shoulder) return 0
  const span = Math.max(1, ankle.y - shoulder.y)
  const standGap = span * 0.62
  const bottomGap = span * 0.28
  return clamp((standGap - (ankle.y - hip.y)) / Math.max(1, standGap - bottomGap), 0, 1)
}

function pressAmount(joints: BuddyJoints) {
  const shoulder = midpoint(joints.leftShoulder, joints.rightShoulder)
  const wrist = midpoint(joints.leftWrist, joints.rightWrist)
  if (!shoulder || !wrist) return 0
  return clamp((shoulder.y - wrist.y + 8) / Math.max(28, shoulder.y * 0.22 + 36), 0, 1)
}

function landmarkFrame(joints: BuddyJoints, view: ViewName, side: "left" | "right") {
  const ankle =
    view === "front"
      ? midpoint(joints.leftAnkle, joints.rightAnkle)
      : (side === "left" ? joints.leftAnkle : joints.rightAnkle) ??
        midpoint(joints.leftAnkle, joints.rightAnkle)
  const heel =
    view === "front"
      ? midpoint(joints.leftHeel, joints.rightHeel)
      : (side === "left" ? joints.leftHeel : joints.rightHeel)
  const hip = midpoint(joints.leftHip, joints.rightHip)
  const shoulder = midpoint(joints.leftShoulder, joints.rightShoulder)
  const nose = joints.nose
  if (!ankle || !shoulder) return null
  const footY = Math.max(ankle.y, heel?.y ?? ankle.y) + Math.max(8, (ankle.y - shoulder.y) * 0.045)
  const headTop = (nose?.y ?? shoulder.y - 28) - Math.max(16, (ankle.y - shoulder.y) * 0.08)
  const centerX =
    view === "front"
      ? (hip?.x ?? shoulder.x)
      : ankle.x * 0.35 + shoulder.x * 0.65
  return {
    centerX,
    footY,
    bodyHeight: Math.max(48, footY - headTop),
  }
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: LoadedSprite,
  frame: { centerX: number; footY: number; bodyHeight: number },
  facing: 1 | -1,
  ghost: boolean,
  alpha: number,
) {
  const metrics = sprite.metrics
  if (!metrics || alpha <= 0.01) return
  const source = ghost ? tintGhost(sprite.image) : sprite.image
  if (!source) return
  const scale = frame.bodyHeight / metrics.bodyHeight
  const width = sprite.image.naturalWidth * scale
  const height = sprite.image.naturalHeight * scale
  const x = frame.centerX - metrics.centerX * scale
  const y = frame.footY - metrics.footY * scale
  ctx.save()
  ctx.globalAlpha *= alpha
  if (facing < 0) {
    ctx.translate(frame.centerX, 0)
    ctx.scale(-1, 1)
    ctx.translate(-frame.centerX, 0)
  }
  ctx.drawImage(source, x, y, width, height)
  ctx.restore()
}

function drawToneRing(
  ctx: CanvasRenderingContext2D,
  frame: { centerX: number; footY: number; bodyHeight: number },
  tone: CueTone,
) {
  if (tone !== "error" && tone !== "warning") return
  ctx.save()
  ctx.strokeStyle = tone === "error" ? "rgba(255, 122, 122, 0.95)" : "rgba(255, 225, 74, 0.95)"
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.ellipse(
    frame.centerX,
    frame.footY - frame.bodyHeight * 0.48,
    frame.bodyHeight * 0.28,
    frame.bodyHeight * 0.52,
    0,
    0,
    Math.PI * 2,
  )
  ctx.stroke()
  ctx.restore()
}

export function drawBuddyCharacter(
  ctx: CanvasRenderingContext2D,
  joints: BuddyJoints,
  style: BuddyStyle,
) {
  const gender = style.gender ?? "male"
  const picked = pickView(joints)
  const frame = landmarkFrame(joints, picked.view, picked.side)
  if (!frame) return
  const press = isPressPose(joints)
  const amount = press ? pressAmount(joints) : squatDepth(joints)
  // Overhead hands rise above the hair, so leave headroom instead of clipping them.
  if (press && amount > 0.35) frame.bodyHeight *= 0.84
  const facing = picked.view === "side" ? facingFromJoints(joints, picked.side) : 1
  const ghost = style.variant === "ghost"
  const exercise: ExerciseAnim = press ? "press" : "squat"
  ensureSprites(gender, picked.view, exercise, amount)
  const sprite = readyAnimSprite(gender, picked.view, exercise, amount)
  if (!sprite) return

  ctx.save()
  ctx.globalAlpha = style.opacity
  // Ghost stays a little larger so the blue standard pose remains visible around the live figure.
  const drawFrame = ghost
    ? { ...frame, bodyHeight: frame.bodyHeight * 1.06, footY: frame.footY + 3 }
    : frame
  // One opaque Blender frame per depth step. No crossfade — avoids double-exposure ghosting.
  drawSprite(ctx, sprite, drawFrame, facing, ghost, 1)
  if (!ghost) drawToneRing(ctx, frame, style.tone)
  ctx.restore()
}
