import type { CameraView } from "@/lib/pose/types"

export type SessionMode = "camera" | "demo"
export type ExerciseId = "squat" | "overhead-press"

export type SessionRep = {
  index: number
  score: number
  issues: string[]
}

export type TrainingSession = {
  id: string
  startedAt: string
  endedAt: string
  exercise: ExerciseId
  view: CameraView
  mode: SessionMode
  reps: SessionRep[]
  averageScore: number | null
  topIssue: string | null
}

const STORAGE_KEY = "squat-cue.sessions.v1"
const MAX_SESSIONS = 40

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

export function loadSessions(): TrainingSession[] {
  if (!canUseStorage()) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isTrainingSession)
      .map((session) => normalizeSession(session as TrainingSession))
  } catch {
    return []
  }
}

export function saveSession(session: TrainingSession): TrainingSession[] {
  const next = [session, ...loadSessions().filter((item) => item.id !== session.id)].slice(
    0,
    MAX_SESSIONS,
  )
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }
  return next
}

export function deleteSession(id: string): TrainingSession[] {
  const next = loadSessions().filter((item) => item.id !== id)
  if (canUseStorage()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }
  return next
}

export function clearSessions(): TrainingSession[] {
  if (canUseStorage()) window.localStorage.removeItem(STORAGE_KEY)
  return []
}

export function buildSession(params: {
  startedAt: string
  exercise: ExerciseId
  view: CameraView
  mode: SessionMode
  reps: SessionRep[]
}): TrainingSession | null {
  if (params.reps.length === 0) return null
  const counts = new Map<string, number>()
  for (const rep of params.reps) {
    for (const issue of rep.issues) {
      counts.set(issue, (counts.get(issue) ?? 0) + 1)
    }
  }
  const topIssue = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
  const averageScore = Math.round(
    params.reps.reduce((sum, rep) => sum + rep.score, 0) / params.reps.length,
  )
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    startedAt: params.startedAt,
    endedAt: new Date().toISOString(),
    exercise: params.exercise,
    view: params.view,
    mode: params.mode,
    reps: params.reps,
    averageScore,
    topIssue,
  }
}

function isTrainingSession(value: unknown): value is TrainingSession {
  if (typeof value !== "object" || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === "string" &&
    typeof record.startedAt === "string" &&
    typeof record.endedAt === "string" &&
    (record.view === "front" || record.view === "side") &&
    (record.mode === "camera" || record.mode === "demo") &&
    Array.isArray(record.reps)
  )
}

function normalizeSession(session: TrainingSession): TrainingSession {
  return {
    ...session,
    exercise: session.exercise === "overhead-press" ? "overhead-press" : "squat",
  }
}
