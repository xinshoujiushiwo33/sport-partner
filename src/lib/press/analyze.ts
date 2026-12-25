import {
  clamp,
  isVisible,
  jointAngleDeg,
  midpoint,
  torsoLeanDeg,
} from "@/lib/pose/geometry"
import { POSE, type CameraView, type Landmark } from "@/lib/pose/types"
import type { CheckResult, CueTone, LiveCue } from "@/lib/squat/analyze"

export type PressPhase =
  | "searching"
  | "calibrating"
  | "ready"
  | "pressing"
  | "lockout"
  | "lowering"

export type PressRepRecord = {
  index: number
  score: number
  maxElbowAngle: number
  lockedOut: boolean
  issues: string[]
}

export type PressMetrics = {
  elbowAngle: number
  leftElbowAngle: number | null
  rightElbowAngle: number | null
  torsoLean: number
  wristHeight: number
  elbowFlare: number | null
  barPathDrift: number | null
  lumbarLean: number | null
}

export type PressFrameResult = {
  phase: PressPhase
  calibrated: boolean
  calibrationProgress: number
  bodyVisible: boolean
  metrics: PressMetrics | null
  checks: CheckResult[]
  cue: LiveCue
  reps: PressRepRecord[]
  currentRepIssues: string[]
}

const STANDING_KNEE = 150
const RACK_ELBOW_MAX = 118
const START_PRESS = 124
const LOCKOUT_ELBOW = 158
const CALIBRATION_MS = 1600
const CALIBRATION_FRAMES = 12

function elbowAngleOf(
  landmarks: Landmark[],
  shoulder: number,
  elbow: number,
  wrist: number,
): number | null {
  if (
    !isVisible(landmarks[shoulder], 0.35) ||
    !isVisible(landmarks[elbow], 0.35) ||
    !isVisible(landmarks[wrist], 0.35)
  ) {
    return null
  }
  return jointAngleDeg(landmarks[shoulder], landmarks[elbow], landmarks[wrist])
}

function standingEnough(landmarks: Landmark[]): boolean {
  const left =
    isVisible(landmarks[POSE.LEFT_HIP], 0.3) &&
    isVisible(landmarks[POSE.LEFT_KNEE], 0.3) &&
    isVisible(landmarks[POSE.LEFT_ANKLE], 0.3)
      ? jointAngleDeg(landmarks[POSE.LEFT_HIP], landmarks[POSE.LEFT_KNEE], landmarks[POSE.LEFT_ANKLE])
      : null
  const right =
    isVisible(landmarks[POSE.RIGHT_HIP], 0.3) &&
    isVisible(landmarks[POSE.RIGHT_KNEE], 0.3) &&
    isVisible(landmarks[POSE.RIGHT_ANKLE], 0.3)
      ? jointAngleDeg(
          landmarks[POSE.RIGHT_HIP],
          landmarks[POSE.RIGHT_KNEE],
          landmarks[POSE.RIGHT_ANKLE],
        )
      : null
  if (left === null && right === null) return true
  return Math.max(left ?? 0, right ?? 0) >= STANDING_KNEE
}

function armsVisible(landmarks: Landmark[], view: CameraView): boolean {
  if (view === "front") {
    return [
      POSE.LEFT_SHOULDER,
      POSE.RIGHT_SHOULDER,
      POSE.LEFT_ELBOW,
      POSE.RIGHT_ELBOW,
      POSE.LEFT_WRIST,
      POSE.RIGHT_WRIST,
      POSE.LEFT_HIP,
      POSE.RIGHT_HIP,
    ].every((index) => isVisible(landmarks[index], 0.35))
  }
  const leftScore =
    (landmarks[POSE.LEFT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_ELBOW]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_WRIST]?.visibility ?? 0)
  const rightScore =
    (landmarks[POSE.RIGHT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_ELBOW]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_WRIST]?.visibility ?? 0)
  const useLeft = leftScore >= rightScore
  return [POSE.LEFT_SHOULDER, POSE.LEFT_ELBOW, POSE.LEFT_WRIST, POSE.LEFT_HIP]
    .map((index) => (useLeft ? index : index + 1))
    .every((index) => isVisible(landmarks[index], 0.35))
}

function measureFront(landmarks: Landmark[]): PressMetrics | null {
  if (!armsVisible(landmarks, "front")) return null
  const leftElbow = elbowAngleOf(
    landmarks,
    POSE.LEFT_SHOULDER,
    POSE.LEFT_ELBOW,
    POSE.LEFT_WRIST,
  )
  const rightElbow = elbowAngleOf(
    landmarks,
    POSE.RIGHT_SHOULDER,
    POSE.RIGHT_ELBOW,
    POSE.RIGHT_WRIST,
  )
  if (leftElbow === null || rightElbow === null) return null
  const shoulder = midpoint(landmarks[POSE.LEFT_SHOULDER], landmarks[POSE.RIGHT_SHOULDER])
  const hip = midpoint(landmarks[POSE.LEFT_HIP], landmarks[POSE.RIGHT_HIP])
  const wrist = midpoint(landmarks[POSE.LEFT_WRIST], landmarks[POSE.RIGHT_WRIST])
  const shoulderSpan = Math.abs(
    landmarks[POSE.LEFT_SHOULDER].x - landmarks[POSE.RIGHT_SHOULDER].x,
  )
  const elbowSpan = Math.abs(landmarks[POSE.LEFT_ELBOW].x - landmarks[POSE.RIGHT_ELBOW].x)
  return {
    elbowAngle: (leftElbow + rightElbow) / 2,
    leftElbowAngle: leftElbow,
    rightElbowAngle: rightElbow,
    torsoLean: torsoLeanDeg(hip, shoulder),
    wristHeight: shoulder.y - wrist.y,
    elbowFlare: shoulderSpan > 0.04 ? elbowSpan / shoulderSpan : null,
    barPathDrift: null,
    lumbarLean: null,
  }
}

function measureSide(landmarks: Landmark[]): PressMetrics | null {
  if (!armsVisible(landmarks, "side")) return null
  const leftScore =
    (landmarks[POSE.LEFT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_ELBOW]?.visibility ?? 0) +
    (landmarks[POSE.LEFT_WRIST]?.visibility ?? 0)
  const rightScore =
    (landmarks[POSE.RIGHT_SHOULDER]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_ELBOW]?.visibility ?? 0) +
    (landmarks[POSE.RIGHT_WRIST]?.visibility ?? 0)
  const useLeft = leftScore >= rightScore
  const shoulder = landmarks[useLeft ? POSE.LEFT_SHOULDER : POSE.RIGHT_SHOULDER]
  const elbow = landmarks[useLeft ? POSE.LEFT_ELBOW : POSE.RIGHT_ELBOW]
  const wrist = landmarks[useLeft ? POSE.LEFT_WRIST : POSE.RIGHT_WRIST]
  const hip = landmarks[useLeft ? POSE.LEFT_HIP : POSE.RIGHT_HIP]
  const elbowAngle = jointAngleDeg(shoulder, elbow, wrist)
  const facing = (landmarks[POSE.NOSE]?.x ?? shoulder.x) >= hip.x ? 1 : -1
  return {
    elbowAngle,
    leftElbowAngle: elbowAngle,
    rightElbowAngle: elbowAngle,
    torsoLean: torsoLeanDeg(hip, shoulder),
    wristHeight: shoulder.y - wrist.y,
    elbowFlare: null,
    barPathDrift: Math.abs(wrist.x - shoulder.x),
    lumbarLean: (hip.x - shoulder.x) * facing,
  }
}

function scoreRep(issues: string[], lockedOut: boolean): number {
  let score = 100
  if (!lockedOut) score -= 26
  for (const issue of issues) {
    if (issue.includes("反弓")) score -= 20
    else if (issue.includes("锁定")) score -= 18
    else if (issue.includes("左右")) score -= 14
    else if (issue.includes("外展")) score -= 12
    else if (issue.includes("轨迹")) score -= 12
    else score -= 8
  }
  return clamp(Math.round(score), 35, 100)
}

export class OverheadPressCoach {
  private view: CameraView
  private phase: PressPhase = "searching"
  private calibrated = false
  private calibrationFrames = 0
  private reps: PressRepRecord[] = []
  private maxElbow = 0
  private maxWristHeight = 0
  private lockedOut = false
  private currentIssues = new Set<string>()
  private lastElbow = 80
  private smoothedElbow: number | null = null
  private pendingPhase: PressPhase | null = null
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

  getReps(): PressRepRecord[] {
    return this.reps
  }

  reset(keepReps = false) {
    this.phase = "searching"
    this.calibrated = false
    this.calibrationFrames = 0
    this.maxElbow = 0
    this.maxWristHeight = 0
    this.lockedOut = false
    this.currentIssues.clear()
    this.lastElbow = 80
    this.smoothedElbow = null
    this.pendingPhase = null
    this.pendingPhaseFrames = 0
    this.heldCue = null
    this.heldCueFrames = 0
    this.calibrationStartedAt = null
    this.lastUpdateAt = 0
    if (!keepReps) this.reps = []
  }

  update(landmarks: Landmark[] | null, timeMs = this.lastUpdateAt + 33): PressFrameResult {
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

    const metrics = this.view === "front" ? measureFront(landmarks) : measureSide(landmarks)
    if (!metrics) {
      this.phase = this.calibrated ? this.phase : "searching"
      return this.snapshot(false, null, [
        {
          id: "partial",
          label: "入镜",
          tone: "warning",
          detail: "手臂关键点被挡住",
        },
      ], {
        id: "partial",
        tone: "warning",
        text:
          this.view === "front"
            ? "正面需要看到双肩、肘、手腕和髋。"
            : "侧面需要看到肩、肘、手腕和髋。",
      })
    }

    metrics.elbowAngle = this.smoothElbow(metrics.elbowAngle)
    const rackReady =
      standingEnough(landmarks) &&
      metrics.torsoLean < 20 &&
      metrics.elbowAngle <= RACK_ELBOW_MAX &&
      metrics.wristHeight > -0.04

    if (!this.calibrated) {
      if (rackReady) {
        this.calibrationFrames += 1
        this.calibrationStartedAt ??= timeMs
        this.phase = "calibrating"
      } else {
        this.calibrationFrames = Math.max(0, this.calibrationFrames - 1)
        if (this.calibrationFrames === 0) this.calibrationStartedAt = null
        this.phase = "searching"
      }
      const heldLongEnough =
        this.calibrationStartedAt !== null && timeMs - this.calibrationStartedAt >= CALIBRATION_MS
      if (this.calibrationFrames >= CALIBRATION_FRAMES && heldLongEnough) {
        this.calibrated = true
        this.phase = "ready"
      } else {
        return this.snapshot(true, metrics, this.buildChecks(metrics, "calibrating"), {
          id: "calibrate",
          tone: "info",
          text: rackReady
            ? "保持架铃姿势，正在标定…"
            : "请先站直，双手举到肩前，进入推举起始姿势。",
        })
      }
    }

    this.advancePhase(metrics)
    this.collectIssues(metrics)
    return this.snapshot(
      true,
      metrics,
      this.buildChecks(metrics, this.phase),
      this.stabilizeCue(this.pickCue(metrics)),
    )
  }

  private smoothElbow(elbow: number): number {
    this.smoothedElbow =
      this.smoothedElbow === null ? elbow : this.smoothedElbow * 0.62 + elbow * 0.38
    return this.smoothedElbow
  }

  private requestPhase(next: PressPhase, framesNeeded = 3) {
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
    if (
      !this.heldCue ||
      cue.id === "press" ||
      cue.id === "lower" ||
      cue.id === "ready" ||
      cue.id === "lockout"
    ) {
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

  private advancePhase(metrics: PressMetrics) {
    const elbow = metrics.elbowAngle
    this.maxElbow = Math.max(this.maxElbow, elbow)
    this.maxWristHeight = Math.max(this.maxWristHeight, metrics.wristHeight)
    const bothLocked =
      this.view === "front"
        ? (metrics.leftElbowAngle ?? 0) >= LOCKOUT_ELBOW &&
          (metrics.rightElbowAngle ?? 0) >= LOCKOUT_ELBOW
        : elbow >= LOCKOUT_ELBOW
    if (bothLocked && metrics.wristHeight > 0.08) {
      this.lockedOut = true
    }

    if (this.phase === "ready" || this.phase === "calibrating") {
      if (metrics.wristHeight > 0.06 || elbow > START_PRESS + 8) this.requestPhase("pressing")
      else this.requestPhase("ready", 2)
    } else if (this.phase === "pressing") {
      if (elbow >= LOCKOUT_ELBOW || metrics.wristHeight > 0.16) this.requestPhase("lockout")
      else if (this.maxWristHeight > 0.1 && metrics.wristHeight < this.maxWristHeight - 0.025) {
        this.requestPhase("lowering")
      }
    } else if (this.phase === "lockout") {
      if (metrics.wristHeight < 0.14 && elbow < this.maxElbow - 10) this.requestPhase("lowering")
    } else if (this.phase === "lowering") {
      if (metrics.wristHeight < 0.03 && elbow <= RACK_ELBOW_MAX + 10 && this.requestPhase("ready")) {
        this.finishRep()
      }
    }
    this.lastElbow = elbow
  }

  private collectIssues(metrics: PressMetrics) {
    if (this.phase === "ready") return
    if (
      metrics.leftElbowAngle !== null &&
      metrics.rightElbowAngle !== null &&
      Math.abs(metrics.leftElbowAngle - metrics.rightElbowAngle) > 16
    ) {
      this.currentIssues.add("左右发力不均")
    }
    if (this.view === "front" && metrics.elbowFlare !== null && metrics.elbowFlare > 1.85) {
      this.currentIssues.add("肘部外展过多")
    }
    if (metrics.lumbarLean !== null && metrics.lumbarLean > 0.045) {
      this.currentIssues.add("腰部过度反弓")
    }
    if (metrics.barPathDrift !== null && metrics.barPathDrift > 0.08) {
      this.currentIssues.add("推举轨迹偏移")
    }
  }

  private finishRep() {
    if (this.maxElbow < 130 && this.maxWristHeight < 0.1) {
      this.maxElbow = 0
      this.maxWristHeight = 0
      this.lockedOut = false
      this.currentIssues.clear()
      return
    }
    const issues = [...this.currentIssues]
    if (!this.lockedOut) issues.unshift("手臂未锁定")
    this.reps = [
      ...this.reps,
      {
        index: this.reps.length + 1,
        score: scoreRep(issues, this.lockedOut),
        maxElbowAngle: this.maxElbow,
        lockedOut: this.lockedOut,
        issues,
      },
    ]
    this.maxElbow = 0
    this.maxWristHeight = 0
    this.lockedOut = false
    this.currentIssues.clear()
  }

  private buildChecks(metrics: PressMetrics, phase: PressPhase): CheckResult[] {
    const checks: CheckResult[] = []
    const moving = phase === "pressing" || phase === "lockout" || phase === "lowering"

    checks.push({
      id: "lockout",
      label: "手臂锁定",
      tone: !moving
        ? "info"
        : metrics.elbowAngle >= LOCKOUT_ELBOW && metrics.wristHeight > 0.08
          ? "good"
          : phase === "lockout"
            ? "warning"
            : "info",
      detail:
        metrics.elbowAngle >= LOCKOUT_ELBOW
          ? "手臂已接近伸直"
          : `当前肘角 ${Math.round(metrics.elbowAngle)}°`,
    })

    checks.push({
      id: "torso",
      label: "躯干稳定",
      tone:
        metrics.torsoLean > 22 || (metrics.lumbarLean !== null && metrics.lumbarLean > 0.05)
          ? "error"
          : metrics.torsoLean > 14 || (metrics.lumbarLean !== null && metrics.lumbarLean > 0.035)
            ? "warning"
            : "good",
      detail:
        metrics.lumbarLean !== null && metrics.lumbarLean > 0.035
          ? "腰部反弓，肋骨放下"
          : `躯干倾斜 ${Math.round(metrics.torsoLean)}°`,
    })

    if (this.view === "front" && metrics.elbowFlare !== null) {
      checks.push({
        id: "flare",
        label: "肘部位置",
        tone: metrics.elbowFlare > 2.05 ? "error" : metrics.elbowFlare > 1.85 ? "warning" : "good",
        detail:
          metrics.elbowFlare > 1.85 ? "肘部外展过多，收到手腕下方" : "肘部在手腕下方",
      })
    }

    if (this.view === "front" && metrics.leftElbowAngle !== null && metrics.rightElbowAngle !== null) {
      const gap = Math.abs(metrics.leftElbowAngle - metrics.rightElbowAngle)
      checks.push({
        id: "symmetry",
        label: "左右对称",
        tone: gap > 18 ? "error" : gap > 12 ? "warning" : "good",
        detail: gap > 12 ? `左右肘角差 ${Math.round(gap)}°` : "两侧推起高度接近",
      })
    }

    if (this.view === "side" && metrics.barPathDrift !== null) {
      checks.push({
        id: "path",
        label: "推举轨迹",
        tone: metrics.barPathDrift > 0.1 ? "error" : metrics.barPathDrift > 0.08 ? "warning" : "good",
        detail:
          metrics.barPathDrift > 0.08 ? "手腕偏离肩的正上方" : "手腕沿肩上方向上推",
      })
    }

    return checks
  }

  private pickCue(metrics: PressMetrics): LiveCue {
    const checks = this.buildChecks(metrics, this.phase)
    const worst = checks.find((check) => check.tone === "error")
    if (worst) return { id: worst.id, tone: "error", text: cueText(worst.id) }
    const warn = checks.find((check) => check.tone === "warning")
    if (warn && this.phase !== "ready") {
      return { id: warn.id, tone: "warning", text: cueText(warn.id) }
    }
    if (this.phase === "ready") {
      return { id: "ready", tone: "good", text: "架铃稳定，可以向上推起。" }
    }
    if (this.phase === "pressing") {
      return { id: "press", tone: "info", text: "向上推起，手腕保持在肩的正上方。" }
    }
    if (this.phase === "lockout") {
      return {
        id: "lockout",
        tone: metrics.elbowAngle >= LOCKOUT_ELBOW ? "good" : "warning",
        text:
          metrics.elbowAngle >= LOCKOUT_ELBOW
            ? "已经锁定，控制下放回到肩前。"
            : "再推高一点，把手臂伸直。",
      }
    }
    return { id: "lower", tone: "info", text: "慢慢放回肩前，核心收紧。" }
  }

  private snapshot(
    bodyVisible: boolean,
    metrics: PressMetrics | null,
    checks: CheckResult[],
    cue: LiveCue,
  ): PressFrameResult {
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
      metrics,
      checks,
      cue,
      reps: this.reps,
      currentRepIssues: [...this.currentIssues],
    }
  }
}

function cueText(id: string): string {
  switch (id) {
    case "lockout":
      return "再推高一点，把手臂完全伸直。"
    case "torso":
      return "肋骨放下，避免腰部过度反弓。"
    case "flare":
      return "肘部收到手腕下方，不要过度外展。"
    case "symmetry":
      return "左右手臂同时推起，不要一边高一边低。"
    case "path":
      return "手腕沿肩的正上方向上推，不要往前送。"
    default:
      return "保持躯干稳定，手腕向上推直。"
  }
}

export function averagePressScore(reps: PressRepRecord[]): number | null {
  if (reps.length === 0) return null
  return Math.round(reps.reduce((sum, rep) => sum + rep.score, 0) / reps.length)
}

export type { CueTone }
