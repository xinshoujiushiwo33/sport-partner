"use client"

import {
  Camera,
  CameraOff,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  SwitchCamera,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Toggle } from "@/components/ui/toggle"
import {
  buildSession,
  clearSessions,
  deleteSession,
  loadSessions,
  saveSession,
  type ExerciseId,
  type TrainingSession,
} from "@/lib/history/sessions"
import { getPoseLandmarker, toLandmarks, type DetectorStatus } from "@/lib/pose/detector"
import { mirrorLandmarks } from "@/lib/pose/geometry"
import { PoseStabilizer, type TrackingQuality } from "@/lib/pose/stabilize"
import type { CameraView, Landmark } from "@/lib/pose/types"
import {
  OverheadPressCoach,
  type PressFrameResult,
} from "@/lib/press/analyze"
import { demoPressLandmarks } from "@/lib/press/demo"
import { buildPressGhost } from "@/lib/press/ghost"
import {
  averageScore,
  SquatCoach,
  type CueTone,
  type SquatFrameResult,
} from "@/lib/squat/analyze"
import { demoSquatLandmarks } from "@/lib/squat/demo"
import { buildStandardGhost } from "@/lib/squat/ghost"
import {
  CoachVoice,
  readVoicePreference,
  writeVoicePreference,
} from "@/lib/voice/coach-voice"
import { BUDDY_NAMES, type BuddyGender } from "./buddy-draw"
import { BuddyMascot } from "./buddy-mascot"
import { drawPoseScene } from "./pose-canvas"

type SessionMode = "idle" | "camera" | "demo"
type StudioFrame = SquatFrameResult | PressFrameResult

const SQUAT_PHASE_LABEL: Record<SquatFrameResult["phase"], string> = {
  searching: "寻找人体",
  calibrating: "标定站姿",
  ready: "准备",
  descending: "下蹲",
  bottom: "底部",
  ascending: "站起",
}

const PRESS_PHASE_LABEL: Record<PressFrameResult["phase"], string> = {
  searching: "寻找人体",
  calibrating: "标定架铃",
  ready: "准备",
  pressing: "上推",
  lockout: "锁定",
  lowering: "下放",
}

const QUALITY_LABEL: Record<TrackingQuality, string> = {
  lost: "未识别到人体",
  holding: "短暂丢失，保持上一帧",
  unstable: "识别抖动",
  stable: "识别稳定",
}

function cueClass(tone: CueTone): string {
  if (tone === "error") return "game-cue game-cue-error"
  if (tone === "warning") return "game-cue game-cue-warning"
  if (tone === "good") return "game-cue game-cue-good"
  return "game-cue game-cue-info"
}

function cueHitLabel(tone: CueTone): string {
  if (tone === "error") return "MISS"
  if (tone === "warning") return "HOLD"
  if (tone === "good") return "HIT"
  return "READY"
}

function checkToneClass(tone: CueTone): string {
  if (tone === "error") return "bg-[#ff4d4d]"
  if (tone === "warning") return "bg-[#ffe14a]"
  if (tone === "good") return "bg-[#3dff8a]"
  return "bg-[#3ec6ff]"
}

function formatSessionTime(iso: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso))
}

export function SquatStudio() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const squatCoachRef = useRef(new SquatCoach("front"))
  const pressCoachRef = useRef(new OverheadPressCoach("front"))
  const stabilizerRef = useRef(new PoseStabilizer())
  const voiceRef = useRef(new CoachVoice())
  const landmarksRef = useRef<Landmark[] | null>(null)
  const rafRef = useRef<number>(0)
  const streamRef = useRef<MediaStream | null>(null)
  const lastVideoTimeRef = useRef(-1)
  const modeRef = useRef<SessionMode>("idle")
  const viewRef = useRef<CameraView>("front")
  const exerciseRef = useRef<ExerciseId>("squat")
  const mirrorRef = useRef(true)
  const pausedRef = useRef(false)
  const demoFaultRef = useRef(false)
  const genderRef = useRef<BuddyGender>("male")
  const characterReadyRef = useRef(false)
  const demoStartedAtRef = useRef(0)
  const sessionStartedAtRef = useRef<string | null>(null)
  const lastSpokenCueRef = useRef("")
  const lastSpokenRepRef = useRef(0)
  const lastCalibratedRef = useRef(false)

  const [mode, setMode] = useState<SessionMode>("idle")
  const [exercise, setExercise] = useState<ExerciseId>("squat")
  const [view, setView] = useState<CameraView>("front")
  const [mirror, setMirror] = useState(true)
  const [paused, setPaused] = useState(false)
  const [demoFault, setDemoFault] = useState(false)
  const [gender, setGender] = useState<BuddyGender>("male")
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user")
  const [modelState, setModelState] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  )
  const [detectorStatus, setDetectorStatus] = useState<DetectorStatus | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [trackingQuality, setTrackingQuality] = useState<TrackingQuality>("lost")
  const [history, setHistory] = useState<TrainingSession[]>([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [frame, setFrame] = useState<StudioFrame>(() =>
    new SquatCoach("front").update(null),
  )

  const activeCoach = () =>
    exerciseRef.current === "overhead-press" ? pressCoachRef.current : squatCoachRef.current

  const persistCurrentSet = useCallback(() => {
    const reps = activeCoach().getReps()
    if (modeRef.current === "idle" || reps.length === 0 || !sessionStartedAtRef.current) {
      return false
    }
    const sessionMode = modeRef.current
    if (sessionMode !== "camera" && sessionMode !== "demo") return false
    const session = buildSession({
      startedAt: sessionStartedAtRef.current,
      exercise: exerciseRef.current,
      view: viewRef.current,
      mode: sessionMode,
      reps,
    })
    if (!session) return false
    setHistory(saveSession(session))
    sessionStartedAtRef.current = new Date().toISOString()
    setSaveNotice(`已保存 ${session.reps.length} 次训练记录`)
    return true
  }, [])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(() => {
    if (viewRef.current === view) return
    persistCurrentSet()
    viewRef.current = view
    squatCoachRef.current.setView(view)
    pressCoachRef.current.setView(view)
    stabilizerRef.current.reset()
    lastSpokenRepRef.current = 0
    lastCalibratedRef.current = false
    sessionStartedAtRef.current = new Date().toISOString()
  }, [persistCurrentSet, view])
  useEffect(() => {
    if (exerciseRef.current === exercise) return
    persistCurrentSet()
    exerciseRef.current = exercise
    window.localStorage.setItem("squat-cue.exercise", exercise)
    squatCoachRef.current.reset()
    pressCoachRef.current.reset()
    stabilizerRef.current.reset()
    lastSpokenRepRef.current = 0
    lastCalibratedRef.current = false
    sessionStartedAtRef.current = new Date().toISOString()
    demoStartedAtRef.current = performance.now()
    setFrame(
      exercise === "overhead-press"
        ? pressCoachRef.current.update(landmarksRef.current, performance.now())
        : squatCoachRef.current.update(landmarksRef.current, performance.now()),
    )
  }, [exercise, persistCurrentSet])
  useEffect(() => {
    mirrorRef.current = mirror
  }, [mirror])
  useEffect(() => {
    pausedRef.current = paused
  }, [paused])
  useEffect(() => {
    demoFaultRef.current = demoFault
  }, [demoFault])
  useEffect(() => {
    genderRef.current = gender
    if (!characterReadyRef.current) return
    window.localStorage.setItem("squat-cue.character", gender)
  }, [gender])
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const enabled = readVoicePreference()
      setVoiceEnabled(enabled)
      voiceRef.current.setEnabled(enabled)
      setHistory(loadSessions())
      const storedExercise = window.localStorage.getItem("squat-cue.exercise")
      if (storedExercise === "squat" || storedExercise === "overhead-press") {
        setExercise(storedExercise)
      }
      const storedCharacter = window.localStorage.getItem("squat-cue.character")
      if (storedCharacter === "male" || storedCharacter === "female") {
        setGender(storedCharacter)
      }
      characterReadyRef.current = true
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [])

  useEffect(() => {
    if (!saveNotice) return
    const timerId = window.setTimeout(() => setSaveNotice(null), 4000)
    return () => window.clearTimeout(timerId)
  }, [saveNotice])

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const startCamera = useCallback(
    async (nextFacing: "user" | "environment") => {
      setCameraError(null)
      setModelState("loading")
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: nextFacing,
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        })
        persistCurrentSet()
        squatCoachRef.current.reset()
        pressCoachRef.current.reset()
        stopCamera()
        streamRef.current = stream
        const video = videoRef.current
        if (!video) throw new Error("video-missing")
        video.srcObject = stream
        await video.play()
        await getPoseLandmarker().then(({ status }) => {
          setDetectorStatus(status)
          setModelState("ready")
        })
        squatCoachRef.current.reset()
        pressCoachRef.current.reset()
        stabilizerRef.current.reset()
        landmarksRef.current = null
        sessionStartedAtRef.current = new Date().toISOString()
        lastSpokenRepRef.current = 0
        lastCalibratedRef.current = false
        voiceRef.current.unlock()
        setFacingMode(nextFacing)
        setMirror(nextFacing === "user")
        setMode("camera")
        setPaused(false)
      } catch (error) {
        if (modeRef.current !== "demo") stopCamera()
        setModelState(modeRef.current === "idle" ? "error" : "ready")
        const name = error instanceof DOMException ? error.name : ""
        if (name === "NotAllowedError") {
          setCameraError("摄像头权限被拒绝。你可以改用演示模式，或在浏览器设置里允许摄像头。")
        } else if (name === "NotFoundError") {
          setCameraError("没有找到可用摄像头。可以先用演示模式查看纠正流程。")
        } else {
          setCameraError("无法打开摄像头或姿态模型。请检查权限后重试，或先进入演示模式。")
        }
      }
    },
    [persistCurrentSet, stopCamera],
  )

  const startDemo = useCallback(async () => {
    setCameraError(null)
    persistCurrentSet()
    stopCamera()
    setModelState("loading")
    try {
      const { status } = await getPoseLandmarker()
      setDetectorStatus(status)
      setModelState("ready")
    } catch {
      setDetectorStatus(null)
      setModelState("ready")
    }
    squatCoachRef.current.reset()
    pressCoachRef.current.reset()
    stabilizerRef.current.reset()
    landmarksRef.current = null
    demoStartedAtRef.current = performance.now()
    sessionStartedAtRef.current = new Date().toISOString()
    lastSpokenRepRef.current = 0
    lastCalibratedRef.current = false
    voiceRef.current.unlock()
    setMode("demo")
    setPaused(false)
    setMirror(false)
  }, [persistCurrentSet, stopCamera])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(parent.clientWidth * ratio)
      canvas.height = Math.round(parent.clientHeight * ratio)
    }
    resize()
    const observer = new ResizeObserver(resize)
    if (canvas.parentElement) observer.observe(canvas.parentElement)

    let cancelled = false
    let detecting = false
    let lastUiUpdate = 0
    const loop = (now: number) => {
      if (cancelled) return
      rafRef.current = requestAnimationFrame(loop)
      if (detecting) return
      detecting = true
      void (async () => {
        try {
          if (pausedRef.current) {
            drawPoseScene(canvas, {
              video: modeRef.current === "camera" ? videoRef.current : null,
              landmarks: landmarksRef.current,
              ghost: null,
              mirror: mirrorRef.current,
              tone: "info",
              demo: modeRef.current === "demo",
              gender: genderRef.current,
            })
            return
          }

          let nextLandmarks: Landmark[] | null = landmarksRef.current
          let shouldAnalyze = modeRef.current !== "camera"
          let quality: TrackingQuality = "stable"
          if (modeRef.current === "demo") {
            nextLandmarks =
              exerciseRef.current === "overhead-press"
                ? demoPressLandmarks(
                    now - demoStartedAtRef.current,
                    viewRef.current,
                    demoFaultRef.current,
                  )
                : demoSquatLandmarks(
                    now - demoStartedAtRef.current,
                    viewRef.current,
                    demoFaultRef.current,
                  )
          } else if (modeRef.current === "camera" && videoRef.current) {
            const video = videoRef.current
            if (video.currentTime !== lastVideoTimeRef.current && video.readyState >= 2) {
              lastVideoTimeRef.current = video.currentTime
              shouldAnalyze = true
              try {
                const { landmarker } = await getPoseLandmarker()
                const result = landmarker.detectForVideo(video, now)
                nextLandmarks = toLandmarks(result.landmarks?.[0])
              } catch {
                nextLandmarks = null
              }
            }
          } else {
            nextLandmarks = null
          }

          if (!shouldAnalyze) {
            drawPoseScene(canvas, {
              video: videoRef.current,
              landmarks: landmarksRef.current,
              ghost: null,
              mirror: mirrorRef.current,
              tone: "info",
              demo: false,
              gender: genderRef.current,
            })
            return
          }

          if (nextLandmarks && modeRef.current === "camera" && mirrorRef.current) {
            nextLandmarks = mirrorLandmarks(nextLandmarks)
          }
          const stabilized =
            modeRef.current === "camera"
              ? stabilizerRef.current.update(nextLandmarks, now)
              : { landmarks: nextLandmarks, quality: nextLandmarks ? "stable" : "lost" }
          quality = stabilized.quality as TrackingQuality
          landmarksRef.current = stabilized.landmarks
          const analysis =
            exerciseRef.current === "overhead-press"
              ? pressCoachRef.current.update(stabilized.landmarks, now)
              : squatCoachRef.current.update(stabilized.landmarks, now)
          const ghost =
            stabilized.landmarks && analysis.metrics
              ? exerciseRef.current === "overhead-press"
                ? buildPressGhost(stabilized.landmarks, viewRef.current)
                : buildStandardGhost(
                    stabilized.landmarks,
                    viewRef.current,
                    "kneeAngle" in analysis.metrics ? analysis.metrics.kneeAngle : 160,
                  )
              : null

          drawPoseScene(canvas, {
            video: modeRef.current === "camera" ? videoRef.current : null,
            landmarks: stabilized.landmarks,
            ghost,
            mirror: modeRef.current === "camera" ? mirrorRef.current : false,
            tone: analysis.cue.tone,
            demo: modeRef.current === "demo",
            gender: genderRef.current,
          })
          if (now - lastUiUpdate > 80) {
            lastUiUpdate = now
            setFrame(analysis)
            setTrackingQuality(quality)
          }
        } finally {
          detecting = false
        }
      })()
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      cancelled = true
      cancelAnimationFrame(rafRef.current)
      observer.disconnect()
    }
  }, [])

  useEffect(() => () => {
    stopCamera()
    voiceRef.current.stop()
  }, [stopCamera])

  useEffect(() => {
    if (mode === "idle" || paused) return
    if (frame.calibrated && !lastCalibratedRef.current) {
      lastCalibratedRef.current = true
      voiceRef.current.speak(
        exercise === "overhead-press" ? "标定完成，可以开始推举。" : "标定完成，可以开始下蹲。",
        { force: true },
      )
    }
    if (frame.reps.length > lastSpokenRepRef.current) {
      const rep = frame.reps[frame.reps.length - 1]
      lastSpokenRepRef.current = frame.reps.length
      const issueText = rep.issues.length > 0 ? `，注意${rep.issues[0]}` : "，动作稳定"
      voiceRef.current.speak(`第${rep.index}次，${rep.score}分${issueText}`, { force: true })
      return
    }
    if (
      (frame.cue.tone === "error" || frame.cue.tone === "warning") &&
      frame.cue.text !== lastSpokenCueRef.current
    ) {
      lastSpokenCueRef.current = frame.cue.text
      voiceRef.current.speak(frame.cue.text)
    }
  }, [exercise, frame, mode, paused])

  const score = averageScore(frame.reps)
  const phaseLabel =
    exercise === "overhead-press"
      ? PRESS_PHASE_LABEL[frame.phase as PressFrameResult["phase"]]
      : SQUAT_PHASE_LABEL[frame.phase as SquatFrameResult["phase"]]
  const liveMetric =
    frame.metrics && "elbowAngle" in frame.metrics
      ? Math.round(frame.metrics.elbowAngle)
      : frame.metrics && "kneeAngle" in frame.metrics
        ? Math.round(frame.metrics.kneeAngle)
        : null
  const lastRep = frame.reps.at(-1)
  const canControl = mode !== "idle"
  const combo = useMemo(() => {
    let streak = 0
    for (let index = frame.reps.length - 1; index >= 0; index -= 1) {
      const rep = frame.reps[index]
      if (rep.score >= 80 && rep.issues.length === 0) streak += 1
      else break
    }
    return streak
  }, [frame.reps])

  const summaryIssues = useMemo(() => {
    const counts = new Map<string, number>()
    for (const rep of frame.reps) {
      for (const issue of rep.issues) {
        counts.set(issue, (counts.get(issue) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [frame.reps])

  const viewHint =
    exercise === "overhead-press"
      ? view === "front"
        ? "正面看左右是否同时推起"
        : "侧面看轨迹和腰部是否反弓"
      : view === "front"
        ? "正面看膝盖是否内扣"
        : "侧面看下蹲深度和躯干前倾"

  return (
    <div className="studio-shell flex min-h-full flex-1 flex-col text-[#f4fbff] lg:h-dvh lg:overflow-hidden">
      <header className="shrink-0 px-4 pt-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BuddyMascot className="size-14 shrink-0" gender={gender} />
            <div>
              <h1 className="game-title text-2xl leading-none sm:text-3xl">健身搭子</h1>
              <p className="mt-1 text-xs font-medium text-[#b7d4f5]">
                {BUDDY_NAMES[gender]}陪你练
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Toggle
              pressed={voiceEnabled}
              onPressedChange={(pressed) => {
                setVoiceEnabled(pressed)
                voiceRef.current.setEnabled(pressed)
                writeVoicePreference(pressed)
                if (pressed) voiceRef.current.unlock()
              }}
              variant="outline"
              aria-label="语音提示"
            >
              {voiceEnabled ? <Volume2 /> : <VolumeX />}
              <span className="hidden sm:inline">语音</span>
            </Toggle>
            <Button
              variant="outline"
              onClick={() => setHistoryOpen(true)}
            >
              <History data-icon="inline-start" />
              记录
              {history.length > 0 ? (
                <span className="stat-num ml-0.5 text-[#ffe14a]">{history.length}</span>
              ) : null}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-3 sm:px-6 lg:min-h-0 lg:overflow-hidden">
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Tabs
              value={exercise}
              onValueChange={(value) => {
                if (value === "squat" || value === "overhead-press") setExercise(value)
              }}
            >
              <TabsList className="game-tab-list h-12 p-1">
                <TabsTrigger value="squat" className="game-tab-trigger px-4">
                  深蹲
                </TabsTrigger>
                <TabsTrigger value="overhead-press" className="game-tab-trigger px-4">
                  肩上推举
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs
              value={view}
              onValueChange={(value) => {
                if (value === "front" || value === "side") setView(value)
              }}
            >
              <TabsList className="game-tab-list h-12 p-1">
                <TabsTrigger value="front" className="game-tab-trigger px-4">
                  正面
                </TabsTrigger>
                <TabsTrigger value="side" className="game-tab-trigger px-4">
                  侧面
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs
              value={gender}
              onValueChange={(value) => {
                if (value === "male" || value === "female") setGender(value)
              }}
            >
              <TabsList className="game-tab-list h-12 p-1">
                <TabsTrigger value="male" className="game-tab-trigger px-4">
                  阿冲
                </TabsTrigger>
                <TabsTrigger value="female" className="game-tab-trigger px-4">
                  小桃
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <p className="text-sm font-medium text-[#b7d4f5]">{viewHint}</p>
        </div>

        <div className="grid flex-1 gap-3 lg:min-h-0 lg:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.78fr)]">
          <section className="flex min-h-[340px] flex-col gap-2 lg:min-h-0">
            <div className="game-stage relative flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-[22px] lg:min-h-0">
              <div className="relative min-h-[280px] flex-1">
              <video ref={videoRef} className="hidden" playsInline muted />
              <canvas ref={canvasRef} className="h-full w-full" />
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 sm:p-4">
                <span className="game-chip px-3 py-1 text-xs font-bold tracking-wide">
                  {mode === "idle" ? "准备开始" : phaseLabel}
                </span>
                <div className="flex flex-col items-end gap-2">
                  <span className="game-chip px-3 py-1 text-xs font-bold">
                    {mode === "demo" ? "演示" : mode === "camera" ? "实时" : "未开始"}
                  </span>
                  {mode !== "idle" ? (
                    <span className="game-chip px-3 py-1 text-xs font-medium text-[#d7ecff]">
                      {QUALITY_LABEL[trackingQuality]}
                    </span>
                  ) : null}
                </div>
              </div>
              {mode === "idle" ? (
                <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#071428] via-[#071428]/50 to-transparent p-4 sm:items-center sm:justify-center sm:bg-[#071428]/35 sm:p-8">
                  <div className="game-panel max-h-full w-full max-w-md overflow-y-auto rounded-[18px] p-3 sm:p-6">
                    <div className="mb-2 flex items-center gap-3 sm:mb-3">
                      <BuddyMascot className="size-12 shrink-0 sm:size-16" gender={gender} />
                      <p className="text-sm font-black leading-5 text-[#ffe14a]">
                        {BUDDY_NAMES[gender]}已经上场，今天练什么？
                      </p>
                    </div>
                    <div className="mb-2 grid grid-cols-2 gap-2 sm:mb-3">
                      {(["male", "female"] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setGender(option)}
                          aria-pressed={gender === option}
                          className={`flex items-center gap-2 rounded-xl border-[3px] px-2 py-1.5 text-left sm:py-2 ${
                            gender === option
                              ? "border-[#071428] bg-[#ff7a1a] text-[#1a1208]"
                              : "border-[#071428] bg-[#0d274d] text-[#d7ecff]"
                          }`}
                        >
                          <BuddyMascot className="size-8 shrink-0 sm:size-10" gender={option} />
                          <span className="text-sm font-black">{BUDDY_NAMES[option]}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs font-black tracking-[0.18em] text-[#ffe14a]">今天练什么</p>
                    <h2 className="game-title mt-1 text-3xl sm:mt-2">
                      {exercise === "overhead-press" ? "肩上推举" : "深蹲"}
                      <span className="ml-2 text-lg text-[#b7d4f5]">
                        {view === "front" ? "正面" : "侧面"}
                      </span>
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-[#d7ecff]">
                      站到能拍到全身的位置。
                      <br className="sm:hidden" />
                      {exercise === "overhead-press"
                        ? "先把双手举到肩前完成标定。"
                        : "先站直两秒完成标定。"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 sm:mt-4">
                      <Button
                        size="lg"
                        onClick={() => void startCamera(facingMode)}
                        disabled={modelState === "loading"}
                      >
                        <Camera data-icon="inline-start" />
                        打开摄像头
                      </Button>
                      <Button
                        size="lg"
                        variant="secondary"
                        onClick={() => void startDemo()}
                      >
                        <Play data-icon="inline-start" />
                        先看演示
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}
              </div>
              {mode !== "idle" ? (
                <div
                  className={`mx-3 mb-3 text-sm sm:mx-4 sm:text-base ${cueClass(frame.cue.tone)}`}
                >
                  <BuddyMascot className="size-10 shrink-0" gender={gender} />
                  <span className="game-cue-tag">{cueHitLabel(frame.cue.tone)}</span>
                  <span className="font-bold leading-6">{frame.cue.text}</span>
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {mode !== "idle" ? (
                <>
                  <Button
                    size="sm"
                    onClick={() => void startCamera(facingMode)}
                    disabled={modelState === "loading"}
                  >
                    <Camera data-icon="inline-start" />
                    {mode === "camera" ? "重开摄像头" : "打开摄像头"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => void startDemo()}>
                    <Play data-icon="inline-start" />
                    演示
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canControl}
                    onClick={() => setPaused((value) => !value)}
                  >
                    {paused ? <Play data-icon="inline-start" /> : <Pause data-icon="inline-start" />}
                    {paused ? "继续" : "暂停"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canControl || frame.reps.length === 0}
                    onClick={() => {
                      if (!persistCurrentSet()) return
                      squatCoachRef.current.reset()
                      pressCoachRef.current.reset()
                      stabilizerRef.current.reset()
                      lastSpokenRepRef.current = 0
                      lastCalibratedRef.current = false
                      setFrame(activeCoach().update(landmarksRef.current, performance.now()))
                    }}
                  >
                    <Save data-icon="inline-start" />
                    保存本组
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!canControl}
                    onClick={() => {
                      squatCoachRef.current.reset()
                      pressCoachRef.current.reset()
                      stabilizerRef.current.reset()
                      lastSpokenRepRef.current = 0
                      lastCalibratedRef.current = false
                      sessionStartedAtRef.current = new Date().toISOString()
                      setSaveNotice(null)
                      setFrame(activeCoach().update(landmarksRef.current, performance.now()))
                    }}
                  >
                    <RotateCcw data-icon="inline-start" />
                    清空本组
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={mode !== "camera"}
                    onClick={() =>
                      void startCamera(facingMode === "user" ? "environment" : "user")
                    }
                  >
                    <SwitchCamera data-icon="inline-start" />
                    镜头
                  </Button>
                  <Toggle
                    pressed={mirror}
                    onPressedChange={setMirror}
                    disabled={mode !== "camera"}
                    variant="outline"
                    size="sm"
                  >
                    镜像
                  </Toggle>
                  <Toggle
                    pressed={demoFault}
                    onPressedChange={setDemoFault}
                    disabled={mode !== "demo"}
                    variant="outline"
                    size="sm"
                  >
                    错误示范
                  </Toggle>
                </>
              ) : (
                <p className="text-xs font-medium text-[#b7d4f5]">
                  {detectorStatus
                    ? `本地识别已就绪 · ${detectorStatus.modelVariant === "full" ? "高精度模型" : "轻量模型"}`
                    : "训练画面只在这台设备上处理"}
                </p>
              )}
            </div>

            {saveNotice ? (
              <Alert>
                <AlertTitle>训练记录已保存</AlertTitle>
                <AlertDescription>{saveNotice}</AlertDescription>
              </Alert>
            ) : null}
            {cameraError ? (
              <Alert variant="destructive">
                <CameraOff />
                <AlertTitle>摄像头不可用</AlertTitle>
                <AlertDescription>{cameraError}</AlertDescription>
              </Alert>
            ) : null}
            {modelState === "loading" ? (
              <Alert>
                <AlertTitle>正在加载姿态模型</AlertTitle>
                <AlertDescription>首次打开会优先加载高精度模型，完成后即可开始纠正。</AlertDescription>
              </Alert>
            ) : null}
          </section>

          <aside className="flex flex-col gap-2 lg:min-h-0 lg:overflow-y-auto">
            <section className="game-panel rounded-[22px] p-4">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-black tracking-[0.16em] text-[#ffe14a]">本组</p>
                  <div className="mt-2 flex items-end gap-2">
                    <span className={`game-badge game-badge-orange game-badge-live px-3 py-2`}>
                      <span className="stat-num text-4xl leading-none">{frame.reps.length}</span>
                    </span>
                    <span className="mb-1 text-sm font-bold text-[#d7ecff]">次</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-[#b7d4f5]">均分</p>
                  <span className="game-badge game-badge-green mt-1 inline-grid px-3 py-1.5">
                    <span className="stat-num text-2xl">{score ?? "—"}</span>
                  </span>
                </div>
              </div>
              {combo >= 2 ? (
                <p className="mt-3 inline-flex rounded-md border-[4px] border-[#071428] bg-[#ffe14a] px-3 py-1 text-xs font-black tracking-wide text-[#1a1208] shadow-[0_4px_0_#071428]">
                  COMBO x{combo}
                </p>
              ) : null}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl border-[3px] border-[#071428] bg-[#0d274d] px-3 py-2.5">
                  <p className="text-xs font-bold text-[#b7d4f5]">
                    {exercise === "overhead-press" ? "肘角" : "膝角"}
                  </p>
                  <p className="stat-num mt-1 text-2xl text-[#3ec6ff]">{liveMetric ?? "—"}</p>
                </div>
                <div className="rounded-xl border-[3px] border-[#071428] bg-[#0d274d] px-3 py-2.5">
                  <p className="text-xs font-bold text-[#b7d4f5]">状态</p>
                  <p className="mt-1 text-sm font-bold">
                    {frame.calibrated
                      ? "可以开始"
                      : exercise === "overhead-press"
                        ? "等待架铃"
                        : "等待站直"}
                  </p>
                </div>
              </div>
              {!frame.calibrated && mode !== "idle" ? (
                <Progress value={Math.round(frame.calibrationProgress * 100)} className="mt-4">
                  <span className="text-xs font-bold text-[#b7d4f5]">
                    {exercise === "overhead-press" ? "架铃标定" : "站姿标定"}
                  </span>
                </Progress>
              ) : null}
            </section>

            <section className="game-panel rounded-[22px] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="game-title text-lg">动作检查</h2>
                <span className="text-xs font-bold text-[#8adcff]">蓝色虚影是标准对照</span>
              </div>
              {frame.checks.length === 0 ? (
                <p className="text-sm leading-6 text-[#d7ecff]">
                  开始训练后，这里会显示当前最需要注意的地方。
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {frame.checks.map((check) => (
                    <li
                      key={check.id}
                      className="flex items-start gap-3 rounded-xl border-2 border-[#071428] bg-[#0d274d] px-3 py-2"
                    >
                      <span className={`mt-1.5 size-3 shrink-0 rounded-full border-2 border-[#071428] ${checkToneClass(check.tone)}`} />
                      <div className="min-w-0">
                        <div className="text-sm font-bold">{check.label}</div>
                        <div className="text-xs leading-5 text-[#b7d4f5]">{check.detail}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="game-panel rounded-[22px] p-4">
              <h2 className="game-title text-lg">刚刚完成</h2>
              {frame.reps.length === 0 ? (
                <p className="mt-3 text-sm leading-6 text-[#d7ecff]">
                  {exercise === "overhead-press"
                    ? "完成一次推起并放回肩前后，这里会记下得分。"
                    : "完成一次完整下蹲并站直后，这里会记下得分。"}
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {frame.reps
                    .slice()
                    .reverse()
                    .slice(0, 3)
                    .map((rep) => (
                      <li
                        key={rep.index}
                        className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#071428] bg-[#0d274d] px-3 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-bold">第 {rep.index} 次</div>
                          <p className="text-xs text-[#b7d4f5]">
                            {rep.issues.length > 0 ? rep.issues.join(" · ") : "动作稳定"}
                          </p>
                        </div>
                        <span className="game-badge game-badge-orange min-w-12 px-2 py-1">
                          <span className="stat-num text-lg">{rep.score}</span>
                        </span>
                      </li>
                    ))}
                </ul>
              )}
              {lastRep ? (
                <p className="mt-3 text-xs leading-5 text-[#b7d4f5]">
                  {"maxElbowAngle" in lastRep
                    ? `最近一次最大肘角 ${Math.round(lastRep.maxElbowAngle)}°${lastRep.lockedOut ? "，手臂已经锁定。" : "，手臂还没完全伸直。"}`
                    : `最近一次最低膝角 ${Math.round(lastRep.minKneeAngle)}°${lastRep.reachedParallel ? "，深度达到平行。" : "，深度还不够。"}`}
                </p>
              ) : null}
              {summaryIssues.length > 0 ? (
                <p className="mt-2 text-xs font-bold text-[#ffe14a]">
                  本组最常见：{summaryIssues[0][0]}（{summaryIssues[0][1]} 次）
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      </main>

      {historyOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-[#071428]/70">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="关闭训练记录"
            onClick={() => setHistoryOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l-4 border-[#071428] bg-[#12305c] p-5 shadow-[-8px_0_0_#3ec6ff]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="game-title text-2xl">训练记录</h2>
                <p className="mt-1 text-sm font-medium text-[#b7d4f5]">只保存在当前浏览器，不会上传。</p>
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setHistoryOpen(false)}
                aria-label="关闭"
              >
                <X />
              </Button>
            </div>
            <div className="mt-5 flex-1 space-y-2 overflow-y-auto">
              {history.length === 0 ? (
                <p className="rounded-xl border-[3px] border-[#071428] bg-[#0d274d] px-4 py-5 text-sm leading-6 text-[#d7ecff]">
                  还没有保存的训练。完成一组后点击「保存本组」。
                </p>
              ) : (
                history.slice(0, 12).map((session) => (
                  <article key={session.id} className="rounded-xl border-[3px] border-[#071428] bg-[#0d274d] px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{formatSessionTime(session.endedAt)}</span>
                      <span className="game-badge game-badge-orange min-w-12 px-2 py-1">
                        <span className="stat-num text-lg">{session.averageScore ?? "—"}</span>
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-5 text-[#b7d4f5]">
                      {session.exercise === "overhead-press" ? "肩上推举" : "深蹲"} ·{" "}
                      {session.view === "front" ? "正面" : "侧面"} · {session.reps.length} 次
                      {session.mode === "demo" ? " · 演示" : ""}
                      {session.topIssue ? ` · ${session.topIssue}` : " · 动作稳定"}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 px-0 text-[#b7d4f5]"
                      onClick={() => setHistory(deleteSession(session.id))}
                    >
                      删除
                    </Button>
                  </article>
                ))
              )}
            </div>
            {history.length > 0 ? (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => setHistory(clearSessions())}
              >
                清空历史
              </Button>
            ) : null}
          </aside>
        </div>
      ) : null}
    </div>
  )
}
