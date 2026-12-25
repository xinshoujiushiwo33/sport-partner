import {
  clamp,
  isVisible,
  jointAngleDeg,
  midpoint,
  torsoLeanDeg,
} from "@/lib/pose/geometry"
import { POSE, type CameraView, type Landmark } from "@/lib/pose/types"

export type SquatPhase =
  | "searching"
  | "calibrating"
  | "ready"
  | "descending"
  | "bottom"
  | "ascending"

export type CueTone = "good" | "warning" | "error" | "info"

export type LiveCue = {
  id: string
  tone: CueTone
  text: string
}

export type CheckResult = {
  id: string
  label: string
  tone: CueTone
  detail: string
}

export type RepRecord = {
  index: number
  score: number
  minKneeAngle: number
  reachedParallel: boolean
  issues: string[]
}

export type FrameMetrics = {
  kneeAngle: number
  leftKneeAngle: number | null
  rightKneeAngle: number | null
  hipAngle: number | null
  torsoLean: number
  depthRatio: number
  kneeTrackRatio: number | null
  heelLift: number | null
  stanceRatio: number | null
}

export type SquatFrameResult = {
  phase: SquatPhase
  calibrated: boolean
  calibrationProgress: number
  bodyVisible: boolean
  metrics: FrameMetrics | null
  checks: CheckResult[]
  cue: LiveCue
  reps: RepRecord[]
  currentRepIssues: string[]
}

type SideChain = {
  shoulder: Landmark
  hip: Landmark
  knee: Landmark
  ankle: Landmark
  heel: Landmark | undefined
  foot: Landmark | undefined
}

const STANDING_KNEE = 158
const START_DESCENT = 150
const PARALLEL_KNEE = 100
const BOTTOM_KNEE = 108
const LOCKOUT_KNEE = 155
const CALIBRATION_MS = 1600
const CALIBRATION_FRAMES = 12

function emptyMetrics(): FrameMetrics {
  return {
    kneeAngle: 180,
    leftKneeAngle: null,
    rightKneeAngle: null,
    hipAngle: null,
    torsoLean: 0,
    depthRatio: 0,
    kneeTrackRatio: null,
    heelLift: null,
    stanceRatio: null,
  }
}

function pickSide(landmarks: Landmark[]): SideChain | null {
  const leftScore =
    (landmarks[POSE.LEFT_HIP]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_KNEE]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_ANKLE]?.visibility ?? 0)
  const rightScore =
    (landmarks[POSE.RIGHT_HIP]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_KNEE]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_ANKLE]?.visibility ?? 0)
  const useLeft = leftScore >= rightScore
  const shoulder = landmarks[useLeft ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]
  const hip = landmarks[useLeft ? POSE.LEFT_HIP : POSE.RIGHT_HIP]
  const knee = landmarks[useLeft ? POSE.LEFT_KNEE : POSE.RIGHT_KNEE]
  const ankle = landmarks[useLeft ? POSE.LEFT_ANKLE : POSE.RIGHT_ANKLE]
  if (![shoulder, hip, knee, ankle].every((point) => isVisible(point, 0.35))) {
    return null
  }
  return {
    shoulder,
    hip,
    knee,
    ankle,
    heel: landmarks[useLeft ? POSE.LEFT_HEEL : POSE.RIGHT_HEEL],
    foot: landmarks[useLeft ? POSE.LEFT_FOOT : POSE.RIGHT_FOOT],
  }
}

function frontBodyVisible(landmarks: Landmark[]): boolean {
  return [
    POSE.LEFT_SHOULDER,
    POSE.RIGHT_SHOULDER,
    POSE.LEFT_HIP,
    POSE.RIGHT_HIP,
    POSE.LEFT_KNEE,
    POSE.RIGHT_KNEE,
    POSE.LEFT_ANKLE,
    POSE.RIGHT_ANKLE,
  ].every((index) => isVisible(landmarks[index], 0.35))
}

function kneeAngleOf(
  landmarks: Landmark[],
  hip: number,
  knee: number,
  ankle: number,
): number | null {
  if (
    !isVisible(landmarks[hip], 0.35) ||
    !isVisible(landmarks[knee], 0.35) ||
    !isVisible(landmarks[ankle], 0.35)
  ) {
    return null
  }
  return jointAngleDeg(landmarks[hip], landmarks[knee], landmarks[ankle])
}

function measureFront(landmarks: Landmark[]): FrameMetrics | null {
  if (!frontBodyVisible(landmarks)) return null
  const leftKnee = kneeAngleOf(
    landmarks,
    POSE.LEFT_HIP,
    POSE.LEFT_KNEE,
    POSE.LEFT_ANKLE,
  )
  const rightKnee = kneeAngleOf(
    landmarks,
    POSE.RIGHT_HIP,
    POSE.RIGHT_KNEE,
    POSE.RIGHT_ANKLE,
  )
  if (leftKnee === null || rightKnee === null) return null

  const hip = midpoint(landmarks[POSE.LEFT_HIP], landmarks[POSE.RIGHT_HIP])
  const knee = midpoint(landmarks[POSE.LEFT_KNEE], landmarks[POSE.RIGHT_KNEE])
  const ankle = midpoint(landmarks[POSE.LEFT_ANKLE], landmarks[POSE.RIGHT_ANKLE])
  const shoulder = midpoint(
    landmarks[POSE.LEFT_SHOULDER],
    landmarks[POSE.RIGHT_SHOULDER],
  )
  const kneeSpan = Math.abs(landmarks[POSE.LEFT_KNEE].x - landmarks[POSE.RIGHT_KNEE].x)
  const ankleSpan = Math.abs(
    landmarks[POSE.LEFT_ANKLE].x - landmarks[POSE.RIGHT_ANKLE].x,
  )
  const shoulderSpan = Math.abs(
    landmarks[POSE.LEFT_SHOULDER].x - landmarks[POSE.RIGHT_SHOULDER].x,
  )
  const leftHeel = landmarks[POSE.LEFT_HEEL]
  const rightHeel = landmarks[POSE.RIGHT_HEEL]
  const leftFoot = landmarks[POSE.LEFT_FOOT]
  const rightFoot = landmarks[POSE.RIGHT_FOOT]
  let heelLift: number | null = null
  if (
    isVisible(leftHeel, 0.3) &&
    isVisible(rightHeel, 0.3) &&
    isVisible(leftFoot, 0.3) &&
    isVisible(rightFoot, 0.3)
  ) {
    heelLift = Math.max(leftFoot.y - leftHeel.y, rightFoot.y - rightHeel.y)
  }

  const standingSpan = Math.max(ankle.y - shoulder.y, 0.2)
  return {
    kneeAngle: (leftKnee + rightKnee) / 2,
    leftKneeAngle: leftKnee,
    rightKneeAngle: rightKnee,
    hipAngle: jointAngleDeg(shoulder, hip, knee),
    torsoLean: torsoLeanDeg(hip, shoulder),
    depthRatio: clamp((knee.y - hip.y) / standingSpan, -0.2, 1),
    kneeTrackRatio: ankleSpan > 0.04 ? kneeSpan / ankleSpan : null,
    heelLift,
    stanceRatio: shoulderSpan > 0.04 ? ankleSpan / shoulderSpan : null,
  }
}

function measureSide(landmarks: Landmark[]): FrameMetrics | null {
  const chain = pickSide(landmarks)
  if (!chain) return null
  const kneeAngle = jointAngleDeg(chain.hip, chain.knee, chain.ankle)
  const hipAngle = jointAngleDeg(chain.shoulder, chain.hip, chain.knee)
  let heelLift: number | null = null
  if (isVisible(chain.heel, 0.3) && isVisible(chain.foot, 0.3)) {
    heelLift = chain.foot.y - chain.heel.y
  }
  const standingSpan = Math.max(chain.ankle.y - chain.shoulder.y, 0.2)
  return {
    kneeAngle,
    leftKneeAngle: kneeAngle,
    rightKneeAngle: kneeAngle,
    hipAngle,
    torsoLean: torsoLeanDeg(chain.hip, chain.shoulder),
    depthRatio: clamp((chain.knee.y - chain.hip.y) / standingSpan, -0.2, 1),
    kneeTrackRatio: null,
    heelLift,
    stanceRatio: null,
  }
}

function scoreRep(issues: string[], reachedParallel: boolean): number {
  let score = 100
  if (!reachedParallel) score -= 28
  for (const issue of issues) {
    if (issue.includes("内扣")) score -= 22
    else if (issue.includes("脚跟")) score -= 16
    else if (issue.includes("前倾")) score -= 14
    else if (issue.includes("左右")) score -= 12
    else if (issue.includes("站距")) score -= 8
    else score -= 8
  }
  return clamp(Math.round(score), 35, 100)
}

export class SquatCoach {
  private view: CameraView
  private phase: SquatPhase = "searching"
  private calibrated = false
  private calibrationFrames = 0
  private reps: RepRecord[] = []
  private minKnee = 180
  private reachedParallel = false
  private currentIssues = new Set<string>()
  private lastKnee = 180
  private heelBaseline: number | null = null
  private heelSamples: number[] = []
  private smoothedKnee: number | null = null
  private pendingPhase: SquatPhase | null = null
  private pendingPhaseFrames = 0
  private heldCue: LiveCue | null = null
  private heldCueFrames = 0
  private calibrationStartedAt: number | null = null
  private lastUpdateAt = 0

  constructor(view: CameraView) {
    this.view = view
  }

  setView(view: CameraView) {
    if (this.view === view) return
    this.view = view
    this.reset(false)
  }

  getReps(): RepRecord[] {
    return this.reps
  }

  reset(keepReps = false) {
    this.phase = "searching"
    this.calibrated = false
    this.calibrationFrames = 0
    this.minKnee = 180
    this.reachedParallel = false
    this.currentIssues.clear()
    this.lastKnee = 180
    this.heelBaseline = null
    this.heelSamples = []
    this.smoothedKnee = null
    this.pendingPhase = null
    this.pendingPhaseFrames = 0
    this.heldCue = null
    this.heldCueFrames = 0
    this.calibrationStartedAt = null
    this.lastUpdateAt = 0
    if (!keepReps) this.reps = []
  }

  update(landmarks: Landmark[] | null, timeMs = this.lastUpdateAt + 33): SquatFrameResult {
    this.lastUpdateAt = timeMs
    if (!landmarks || landmarks.length < 33) {
      this.phase = this.calibrated ? "ready" : "searching"
      return this.snapshot(false, null, [
        {
          id: "no-pose",
          label: "入镜",
          tone: "info",
          detail: "请全身进入画面",
        },
      ], {
        id: "no-pose",
        tone: "info",
        text: "请站到镜头前，确保头到脚都在画面里。",
      })
    }

    const metrics =
      this.view === "front" ? measureFront(landmarks) : measureSide(landmarks)
    if (!metrics) {
      this.phase = this.calibrated ? this.phase : "searching"
      return this.snapshot(false, null, [
        {
          id: "partial",
          label: "入镜",
          tone: "warning",
          detail: "关键关节被挡住",
        },
      ], {
        id: "partial",
        tone: "warning",
        text:
          this.view === "front"
            ? "正面需要看到双肩、髋、膝和脚踝。"
            : "侧面需要看到肩、髋、膝和脚踝。",
      })
    }

    metrics.kneeAngle = this.smoothKnee(metrics.kneeAngle)

    if (!this.calibrated) {
      const standing = metrics.kneeAngle >= STANDING_KNEE && metrics.torsoLean < 18
      if (standing) {
        this.calibrationFrames += 1
        this.calibrationStartedAt ??= timeMs
        this.phase = "calibrating"
        if (metrics.heelLift !== null) this.heelSamples.push(metrics.heelLift)
      } else {
        this.calibrationFrames = Math.max(0, this.calibrationFrames - 1)
        if (this.calibrationFrames === 0) this.calibrationStartedAt = null
        this.phase = "searching"
      }
      const stoodLongEnough =
        this.calibrationStartedAt !== null && timeMs - this.calibrationStartedAt >= CALIBRATION_MS
      if (this.calibrationFrames >= CALIBRATION_FRAMES && stoodLongEnough) {
        this.calibrated = true
        this.phase = "ready"
        if (this.heelSamples.length > 0) {
          const sorted = [...this.heelSamples].sort((a, b) => a - b)
          this.heelBaseline = sorted[Math.floor(sorted.length / 2)]
        }
      } else {
        return this.snapshot(true, metrics, this.buildChecks(metrics, "calibrating"), {
          id: "calibrate",
          tone: "info",
          text: standing
            ? "保持站直，正在标定站姿…"
            : "请先站直，双脚与肩同宽，面对或侧对镜头。",
        })
      }
    }

    this.advancePhase(metrics)
    this.collectIssues(metrics)
    const checks = this.buildChecks(metrics, this.phase)
    return this.snapshot(true, metrics, checks, this.stabilizeCue(this.pickCue(metrics, checks)))
  }

  private smoothKnee(knee: number): number {
    this.smoothedKnee =
      this.smoothedKnee === null ? knee : this.smoothedKnee * 0.62 + knee * 0.38
    return this.smoothedKnee
  }

  private requestPhase(next: SquatPhase, framesNeeded = 3) {
    if (next === this.phase) {
      this.pendingPhase = null
      this.pendingPhaseFrames = 0
      return false
    }
    if (this.pendingPhase !== next) {
      this.pendingPhase = next
      this.pendingPhaseFrames = 1
      return false
    }
    this.pendingPhaseFrames += 1
    if (this.pendingPhaseFrames < framesNeeded) return false
    this.phase = next
    this.pendingPhase = null
    this.pendingPhaseFrames = 0
    return true
  }

  private stabilizeCue(cue: LiveCue): LiveCue {
    if (!this.heldCue || cue.id === "ascend" || cue.id === "descend" || cue.id === "ready") {
      this.heldCue = cue
      this.heldCueFrames = 0
      return cue
    }
    if (cue.id === this.heldCue.id) {
      this.heldCue = cue
      this.heldCueFrames = 0
      return cue
    }
    if (cue.tone === "error" && this.heldCue.tone !== "error") {
      this.heldCue = cue
      this.heldCueFrames = 0
      return cue
    }
    this.heldCueFrames += 1
    if (this.heldCueFrames >= 8) {
      this.heldCue = cue
      this.heldCueFrames = 0
      return cue
    }
    return this.heldCue
  }

  private advancePhase(metrics: FrameMetrics) {
    const knee = metrics.kneeAngle
    this.minKnee = Math.min(this.minKnee, knee)
    if (knee <= PARALLEL_KNEE || metrics.depthRatio <= 0.04) {
      this.reachedParallel = true
    }

    if (this.phase === "ready" || this.phase === "calibrating") {
      if (knee < START_DESCENT) this.requestPhase("descending")
      else this.requestPhase("ready", 2)
    } else if (this.phase === "descending") {
      if (knee <= BOTTOM_KNEE || knee > this.lastKnee + 3) this.requestPhase("bottom")
    } else if (this.phase === "bottom") {
      if (knee > this.minKnee + 8) this.requestPhase("ascending")
    } else if (this.phase === "ascending") {
      if (knee >= LOCKOUT_KNEE && this.requestPhase("ready")) {
        this.finishRep()
      }
    }
    this.lastKnee = knee
  }

  private collectIssues(metrics: FrameMetrics) {
    if (this.phase === "ready") return
    if (this.view === "front" && metrics.kneeTrackRatio !== null) {
      if (metrics.kneeTrackRatio < 0.72) this.currentIssues.add("膝盖内扣")
    }
    if (
      metrics.leftKneeAngle !== null &&
      metrics.rightKneeAngle !== null &&
      Math.abs(metrics.leftKneeAngle - metrics.rightKneeAngle) > 16
    ) {
      this.currentIssues.add("左右发力不均")
    }
    if (this.heelLifted(metrics)) {
      this.currentIssues.add("脚跟离地")
    }
    if (metrics.torsoLean > 58) this.currentIssues.add("躯干过度前倾")
    if (this.view === "front" && metrics.stanceRatio !== null) {
      if (metrics.stanceRatio < 0.85 || metrics.stanceRatio > 1.7) {
        this.currentIssues.add("站距不合适")
      }
    }
  }

  private finishRep() {
    if (this.minKnee > 145) {
      this.minKnee = 180
      this.reachedParallel = false
      this.currentIssues.clear()
      return
    }
    const issues = [...this.currentIssues]
    if (!this.reachedParallel) issues.unshift("深度未到平行")
    this.reps = [
      ...this.reps,
      {
        index: this.reps.length + 1,
        score: scoreRep(issues, this.reachedParallel),
        minKneeAngle: this.minKnee,
        reachedParallel: this.reachedParallel,
        issues,
      },
    ]
    this.minKnee = 180
    this.reachedParallel = false
    this.currentIssues.clear()
  }

  private buildChecks(metrics: FrameMetrics, phase: SquatPhase): CheckResult[] {
    const checks: CheckResult[] = []
    const moving = phase === "descending" || phase === "bottom" || phase === "ascending"

    if (this.view === "front") {
      const ratio = metrics.kneeTrackRatio
      checks.push({
        id: "knees",
        label: "膝盖轨迹",
        tone:
          ratio === null
            ? "info"
            : ratio < 0.62
              ? "error"
              : ratio < 0.72
                ? "warning"
                : "good",
        detail:
          ratio === null
            ? "等待脚踝入镜"
            : ratio < 0.72
              ? "膝盖向内扣，对准脚尖"
              : "膝盖朝向脚尖",
      })
    }

    checks.push({
      id: "depth",
      label: "下蹲深度",
      tone: !moving
        ? "info"
        : metrics.kneeAngle <= PARALLEL_KNEE || metrics.depthRatio <= 0.04
          ? "good"
          : phase === "bottom"
            ? "warning"
            : "info",
      detail:
        metrics.kneeAngle <= PARALLEL_KNEE || metrics.depthRatio <= 0.04
          ? "髋已到膝线附近"
          : `当前膝角 ${Math.round(metrics.kneeAngle)}°`,
    })

    checks.push({
      id: "torso",
      label: "躯干角度",
      tone:
        metrics.torsoLean > 62 ? "error" : metrics.torsoLean > 50 ? "warning" : "good",
      detail:
        metrics.torsoLean > 50
          ? `前倾 ${Math.round(metrics.torsoLean)}°，胸口再抬一点`
          : `前倾 ${Math.round(metrics.torsoLean)}°`,
    })

    if (metrics.heelLift !== null) {
      checks.push({
        id: "heels",
        label: "脚跟",
        tone: this.heelLifted(metrics) ? "error" : "good",
        detail: this.heelLifted(metrics) ? "脚跟离地，重心回到全脚掌" : "脚跟稳定",
      })
    }

    if (
      metrics.leftKneeAngle !== null &&
      metrics.rightKneeAngle !== null &&
      this.view === "front"
    ) {
      const gap = Math.abs(metrics.leftKneeAngle - metrics.rightKneeAngle)
      checks.push({
        id: "symmetry",
        label: "左右对称",
        tone: gap > 18 ? "error" : gap > 12 ? "warning" : "good",
        detail: gap > 12 ? `左右膝角差 ${Math.round(gap)}°` : "两侧膝角接近",
      })
    }

    return checks
  }

  private pickCue(metrics: FrameMetrics, checks: CheckResult[]): LiveCue {
    const worst = checks.find((check) => check.tone === "error")
    if (worst) {
      return { id: worst.id, tone: "error", text: cueText(worst.id, this.view) }
    }
    const warn = checks.find((check) => check.tone === "warning")
    if (warn && this.phase !== "ready") {
      return { id: warn.id, tone: "warning", text: cueText(warn.id, this.view) }
    }
    if (this.phase === "ready") {
      return { id: "ready", tone: "good", text: "站姿稳定，可以开始下蹲。" }
    }
    if (this.phase === "descending") {
      return { id: "descend", tone: "info", text: "继续下蹲，髋部向后向下坐。" }
    }
    if (this.phase === "bottom") {
      return {
        id: "bottom",
        tone: metrics.kneeAngle <= PARALLEL_KNEE ? "good" : "warning",
        text:
          metrics.kneeAngle <= PARALLEL_KNEE
            ? "深度到位，脚跟踩实后站起。"
            : "再蹲低一点，大腿接近平行地面。",
      }
    }
    return {
      id: "ascend",
      tone: "info",
      text:
        this.view === "front"
          ? "向上站起，膝盖保持对准脚尖。"
          : "向上站起，脚跟踩实，躯干保持稳定。",
    }
  }

  private heelLifted(metrics: FrameMetrics): boolean {
    if (metrics.heelLift === null) return false
    const baseline = this.heelBaseline ?? 0
    return metrics.heelLift - baseline > 0.016
  }

  private snapshot(
    bodyVisible: boolean,
    metrics: FrameMetrics | null,
    checks: CheckResult[],
    cue: LiveCue,
  ): SquatFrameResult {
    return {
      phase: this.phase,
      calibrated: this.calibrated,
      calibrationProgress: clamp(
        this.calibrationStartedAt === null
          ? 0
          : (this.lastUpdateAt - this.calibrationStartedAt) / CALIBRATION_MS,
        0,
        1,
      ),
      bodyVisible,
      metrics: metrics ?? (bodyVisible ? emptyMetrics() : null),
      checks,
      cue,
      reps: this.reps,
      currentRepIssues: [...this.currentIssues],
    }
  }
}

function cueText(id: string, view: CameraView): string {
  switch (id) {
    case "knees":
      return "膝盖向外打开，对准脚尖，不要内扣。"
    case "depth":
      return "再蹲低一点，髋部降到接近膝盖高度。"
    case "torso":
      return "胸口抬起，避免上身过度前倾。"
    case "heels":
      return "脚跟踩实地面，重心放在全脚掌。"
    case "symmetry":
      return "左右腿均匀发力，不要把重量压到一侧。"
    default:
      return view === "front" ? "保持膝盖对准脚尖。" : "保持躯干稳定，脚跟踩实。"
  }
}

export function averageScore(reps: Array<{ score: number }>): number | null {
  if (reps.length === 0) return null
  return Math.round(reps.reduce((sum, rep) => sum + rep.score, 0) / reps.length)
}

