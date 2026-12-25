"use client"

import {
  Camera,
  CameraOff,
  Pause,
  Play,
  RotateCcw,
  Save,
  SwitchCamera,
  Volume2,
  VolumeX,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  if (tone === "error") return "border-rose-400/40 bg-rose-500/15 text-rose-50"
  if (tone === "warning") return "border-amber-400/40 bg-amber-500/15 text-amber-50"
  if (tone === "good") return "border-emerald-400/40 bg-emerald-500/15 text-emerald-50"
  return "border-sky-400/40 bg-sky-500/15 text-sky-50"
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
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user")
  const [modelState, setModelState] = useState<"idle" | "loading" | "ready" | "error">(
    "idle",
  )
  const [detectorStatus, setDetectorStatus] = useState<DetectorStatus | null>(null)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [trackingQuality, setTrackingQuality] = useState<TrackingQuality>("lost")
  const [history, setHistory] = useState<TrainingSession[]>([])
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
    const frameId = window.requestAnimationFrame(() => {
      const enabled = readVoicePreference()
      setVoiceEnabled(enabled)
      voiceRef.current.setEnabled(enabled)
      setHistory(loadSessions())
      const storedExercise = window.localStorage.getItem("squat-cue.exercise")
      if (storedExercise === "squat" || storedExercise === "overhead-press") {
        setExercise(storedExercise)
      }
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

  const summaryIssues = useMemo(() => {
    const counts = new Map<string, number>()
    for (const rep of frame.reps) {
      for (const issue of rep.issues) {
        counts.set(issue, (counts.get(issue) ?? 0) + 1)
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [frame.reps])

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[#07110d] text-emerald-50">
      <header className="border-b border-white/10 px-4 py-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs tracking-[0.24em] text-emerald-300/80">LIVE FORM COACH</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">健身搭子</h1>
            <p className="mt-1 max-w-2xl text-sm text-emerald-100/70">
              打开摄像头做深蹲或肩上推举，系统在本地对照标准动作，即时提示并语音纠正。训练记录保存在这台设备上，画面不会上传。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{exercise === "overhead-press" ? "肩上推举" : "深蹲"}</Badge>
            <Badge variant="outline">本地推理</Badge>
            {detectorStatus ? (
              <Badge variant="outline">
                {detectorStatus.delegate} · {detectorStatus.modelVariant === "full" ? "高精度模型" : "轻量模型"}
              </Badge>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.9fr)] sm:px-6">
        <section className="flex min-h-[420px] flex-col gap-3">
          <div className="relative min-h-[420px] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_0_0_1px_rgba(16,185,129,0.08)]">
            <video ref={videoRef} className="hidden" playsInline muted />
            <canvas ref={canvasRef} className="h-full w-full" />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
              <Badge className="bg-black/55 text-emerald-50">{phaseLabel}</Badge>
              <div className="flex flex-col items-end gap-2">
                <Badge className="bg-black/55 text-emerald-50">
                  {mode === "demo" ? "演示模式" : mode === "camera" ? "实时摄像头" : "未开始"}
                </Badge>
                {mode !== "idle" ? (
                  <Badge className="bg-black/55 text-emerald-50">{QUALITY_LABEL[trackingQuality]}</Badge>
                ) : null}
              </div>
            </div>
            <div
              className={`absolute inset-x-3 bottom-3 rounded-xl border px-4 py-3 text-sm sm:text-base ${cueClass(frame.cue.tone)}`}
            >
              {frame.cue.text}
            </div>
            {mode === "idle" ? (
              <div className="absolute inset-0 flex items-center justify-center bg-[#07110d]/72 p-6">
                <div className="max-w-md text-center">
                  <p className="text-lg font-medium">把手机或电脑放到能拍到全身的位置</p>
                  <p className="mt-2 text-sm text-emerald-100/70">
                    {exercise === "overhead-press"
                      ? "正面适合看左右是否同时推起，侧面适合看轨迹和腰部是否反弓。开始后先举到肩前完成标定。"
                      : "正面适合看膝盖是否内扣，侧面适合看下蹲深度和躯干前倾。开始后先站直两秒完成标定。"}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => void startCamera(facingMode)} disabled={modelState === "loading"}>
              <Camera data-icon="inline-start" />
              {mode === "camera" ? "重新打开摄像头" : "打开摄像头"}
            </Button>
            <Button variant="secondary" onClick={() => void startDemo()}>
              <Play data-icon="inline-start" />
              演示模式
            </Button>
            <Button
              variant="outline"
              disabled={!canControl}
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? <Play data-icon="inline-start" /> : <Pause data-icon="inline-start" />}
              {paused ? "继续" : "暂停"}
            </Button>
            <Button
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
              variant="outline"
              disabled={mode !== "camera"}
              onClick={() =>
                void startCamera(facingMode === "user" ? "environment" : "user")
              }
            >
              <SwitchCamera data-icon="inline-start" />
              切换镜头
            </Button>
            <Toggle
              pressed={mirror}
              onPressedChange={setMirror}
              disabled={mode !== "camera"}
              variant="outline"
            >
              镜像
            </Toggle>
            <Toggle
              pressed={voiceEnabled}
              onPressedChange={(pressed) => {
                setVoiceEnabled(pressed)
                voiceRef.current.setEnabled(pressed)
                writeVoicePreference(pressed)
                if (pressed) voiceRef.current.unlock()
              }}
              variant="outline"
            >
              {voiceEnabled ? <Volume2 /> : <VolumeX />}
              语音
            </Toggle>
            <Toggle
              pressed={demoFault}
              onPressedChange={setDemoFault}
              disabled={mode !== "demo"}
              variant="outline"
            >
              演示错误动作
            </Toggle>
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

        <aside className="flex flex-col gap-4">
          <Card className="bg-[#0d1c16] text-emerald-50 ring-white/10">
            <CardHeader>
              <CardTitle>训练动作</CardTitle>
              <CardDescription className="text-emerald-100/65">
                切换后会重新标定，未保存的本组会先写入历史。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                value={exercise}
                onValueChange={(value) => {
                  if (value === "squat" || value === "overhead-press") setExercise(value)
                }}
              >
                <TabsList className="w-full">
                  <TabsTrigger value="squat">深蹲</TabsTrigger>
                  <TabsTrigger value="overhead-press">肩上推举</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardContent>
          </Card>

          <Card className="bg-[#0d1c16] text-emerald-50 ring-white/10">
            <CardHeader>
              <CardTitle>拍摄视角</CardTitle>
              <CardDescription className="text-emerald-100/65">
                切换后会重新标定。
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                value={view}
                onValueChange={(value) => {
                  if (value === "front" || value === "side") setView(value)
                }}
              >
                <TabsList className="w-full">
                  <TabsTrigger value="front">正面</TabsTrigger>
                  <TabsTrigger value="side">侧面</TabsTrigger>
                </TabsList>
              </Tabs>
              <p className="mt-3 text-sm text-emerald-100/70">
                {exercise === "overhead-press"
                  ? view === "front"
                    ? "正面重点检查左右是否同时推起、肘部位置和手臂锁定。"
                    : "侧面重点检查推举轨迹、腰部反弓和手臂锁定。"
                  : view === "front"
                    ? "正面重点检查膝盖内扣、左右对称和站距。"
                    : "侧面重点检查下蹲深度、躯干前倾和脚跟是否离地。"}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#0d1c16] text-emerald-50 ring-white/10">
            <CardHeader>
              <CardTitle>本组进度</CardTitle>
              <CardDescription className="text-emerald-100/65">
                {frame.calibrated
                  ? "标定完成，开始计数。"
                  : exercise === "overhead-press"
                    ? "举到肩前后自动标定。"
                    : "站直后自动标定。"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-white/5 px-2 py-3">
                  <div className="text-2xl font-semibold">{frame.reps.length}</div>
                  <div className="text-xs text-emerald-100/60">次数</div>
                </div>
                <div className="rounded-xl bg-white/5 px-2 py-3">
                  <div className="text-2xl font-semibold">{score ?? "—"}</div>
                  <div className="text-xs text-emerald-100/60">均分</div>
                </div>
                <div className="rounded-xl bg-white/5 px-2 py-3">
                  <div className="text-2xl font-semibold">
                    {liveMetric ?? "—"}
                  </div>
                  <div className="text-xs text-emerald-100/60">
                    {exercise === "overhead-press" ? "肘角" : "膝角"}
                  </div>
                </div>
              </div>
              {!frame.calibrated ? (
                <Progress value={Math.round(frame.calibrationProgress * 100)}>
                  <span className="text-xs text-emerald-100/70">
                    {exercise === "overhead-press" ? "架铃标定" : "站姿标定"}
                  </span>
                </Progress>
              ) : null}
              <div className="space-y-2">
                {frame.checks.map((check) => (
                  <div
                    key={check.id}
                    className="flex items-start justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"
                  >
                    <div>
                      <div className="text-sm font-medium">{check.label}</div>
                      <div className="text-xs text-emerald-100/65">{check.detail}</div>
                    </div>
                    <Badge
                      variant={
                        check.tone === "error"
                          ? "destructive"
                          : check.tone === "good"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {check.tone === "good"
                        ? "稳定"
                        : check.tone === "error"
                          ? "纠正"
                          : check.tone === "warning"
                            ? "注意"
                            : "观察"}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0d1c16] text-emerald-50 ring-white/10">
            <CardHeader>
              <CardTitle>动作记录</CardTitle>
              <CardDescription className="text-emerald-100/65">
                {exercise === "overhead-press"
                  ? "蓝色虚线是当前相位的标准推举对照。"
                  : "蓝色虚线是当前相位的标准深蹲对照。"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {frame.reps.length === 0 ? (
                <p className="text-sm text-emerald-100/65">
                  {exercise === "overhead-press"
                    ? "完成一次推起并放回肩前后，这里会记录得分和问题。"
                    : "完成一次完整下蹲并站直后，这里会记录得分和问题。"}
                </p>
              ) : (
                <ul className="space-y-2">
                  {frame.reps
                    .slice()
                    .reverse()
                    .slice(0, 6)
                    .map((rep) => (
                      <li
                        key={rep.index}
                        className="rounded-lg bg-white/5 px-3 py-2 text-sm"
                      >
                        <div className="flex items-center justify-between">
                          <span>第 {rep.index} 次</span>
                          <span>{rep.score} 分</span>
                        </div>
                        <p className="mt-1 text-xs text-emerald-100/65">
                          {rep.issues.length > 0 ? rep.issues.join(" · ") : "这次动作稳定"}
                        </p>
                      </li>
                    ))}
                </ul>
              )}
              {lastRep ? (
                <p className="text-xs text-emerald-100/60">
                  {"maxElbowAngle" in lastRep
                    ? `最近一次最大肘角 ${Math.round(lastRep.maxElbowAngle)}°${lastRep.lockedOut ? "，手臂已经锁定。" : "，手臂还没完全伸直。"}`
                    : `最近一次最低膝角 ${Math.round(lastRep.minKneeAngle)}°${lastRep.reachedParallel ? "，深度达到平行。" : "，深度还不够。"}`}
                </p>
              ) : null}
              {summaryIssues.length > 0 ? (
                <div className="rounded-lg border border-white/10 px-3 py-2 text-sm">
                  本组最常见问题：{summaryIssues[0][0]}（{summaryIssues[0][1]} 次）
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card className="bg-[#0d1c16] text-emerald-50 ring-white/10">
            <CardHeader>
              <CardTitle>训练历史</CardTitle>
              <CardDescription className="text-emerald-100/65">
                记录只保存在当前浏览器，不会上传。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {history.length === 0 ? (
                <p className="text-sm text-emerald-100/65">
                  还没有保存的训练。完成一组后点击「保存本组」。
                </p>
              ) : (
                <ul className="space-y-2">
                  {history.slice(0, 8).map((session) => (
                    <li key={session.id} className="rounded-lg bg-white/5 px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span>{formatSessionTime(session.endedAt)}</span>
                        <span>{session.averageScore ?? "—"} 分</span>
                      </div>
                      <p className="mt-1 text-xs text-emerald-100/65">
                        {session.exercise === "overhead-press" ? "肩上推举" : "深蹲"} ·{" "}
                        {session.view === "front" ? "正面" : "侧面"} · {session.reps.length} 次
                        {session.mode === "demo" ? " · 演示" : ""}
                        {session.topIssue ? ` · ${session.topIssue}` : " · 动作稳定"}
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1 px-0 text-emerald-100/70"
                        onClick={() => setHistory(deleteSession(session.id))}
                      >
                        删除
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {history.length > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHistory(clearSessions())}
                >
                  清空历史
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </main>
    </div>
  )
}
