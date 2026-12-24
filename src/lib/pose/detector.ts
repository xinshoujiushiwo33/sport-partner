import type { Landmark } from "./types"

const MEDIAPIPE_VERSION = "1.5.0"
const LOCAL_WASM_ROOT = "/models/wasm"
const CDN_WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
const LOCAL_MODEL = "/models/pose_landmarker_lite.task"
const CDN_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"

export type DetectorStatus = {
  modelSource: "local" | "cdn"
  delegate: "GPU" | "CPU"
}

type PoseLandmarkerLike = {
  detectForVideo: (
    video: HTMLVideoElement,
    timestamp: number,
  ) => { landmarks?: Array<Array<{ x: number; y: number; z: number; visibility?: number }>> }
  close: () => void
}

let landmarkerPromise: Promise<{
  landmarker: PoseLandmarkerLike
  status: DetectorStatus
}> | null = null

async function assetExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD" })
    return response.ok
  } catch {
    return false
  }
}

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas")
    return Boolean(canvas.getContext("webgl2"))
  } catch {
    return false
  }
}

export async function getPoseLandmarker(): Promise<{
  landmarker: PoseLandmarkerLike
  status: DetectorStatus
}> {
  if (landmarkerPromise) return landmarkerPromise

  const pending: Promise<{
    landmarker: PoseLandmarkerLike
    status: DetectorStatus
  }> = (async () => {
    const vision = await import("@mediapipe/tasks-vision")
    const [hasLocalWasm, hasLocalModel] = await Promise.all([
      assetExists(`${LOCAL_WASM_ROOT}/vision_wasm_internal.wasm`),
      assetExists(LOCAL_MODEL),
    ])
    const wasmRoot = hasLocalWasm ? LOCAL_WASM_ROOT : CDN_WASM_ROOT
    const modelAssetPath = hasLocalModel ? LOCAL_MODEL : CDN_MODEL
    const modelSource: DetectorStatus["modelSource"] =
      hasLocalWasm && hasLocalModel ? "local" : "cdn"
    const fileset = await vision.FilesetResolver.forVisionTasks(wasmRoot)
    const preferred: "GPU" | "CPU" = hasWebGL2() ? "GPU" : "CPU"

    const create = async (delegate: "GPU" | "CPU") =>
      vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })

    try {
      const landmarker = await create(preferred)
      return {
        landmarker,
        status: {
          modelSource,
          delegate: preferred,
        } satisfies DetectorStatus,
      }
    } catch (error) {
      if (preferred !== "GPU") throw error
      const landmarker = await create("CPU")
      return {
        landmarker,
        status: {
          modelSource,
          delegate: "CPU",
        } satisfies DetectorStatus,
      }
    }
  })().catch((error) => {
    landmarkerPromise = null
    throw error
  })

  landmarkerPromise = pending
  return pending
}

export function toLandmarks(
  raw: Array<{ x: number; y: number; z: number; visibility?: number }> | undefined,
): Landmark[] | null {
  if (!raw || raw.length < 33) return null
  return raw.map((point) => ({
    x: point.x,
    y: point.y,
    z: point.z,
    visibility: point.visibility ?? 0.9,
  }))
}
