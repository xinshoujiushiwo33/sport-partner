import type { Landmark } from "./types"

const MEDIAPIPE_VERSION = "1.5.0"
const LOCAL_WASM_ROOT = "/models/wasm"
const CDN_WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`
const LOCAL_FULL_MODEL = "/models/pose_landmarker_full.task"
const LOCAL_LITE_MODEL = "/models/pose_landmarker_lite.task"
const CDN_FULL_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task"
const CDN_LITE_MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"

export type DetectorStatus = {
  modelSource: "local" | "cdn"
  modelVariant: "full" | "lite"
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
    const [hasLocalWasm, hasLocalFull, hasLocalLite] = await Promise.all([
      assetExists(`${LOCAL_WASM_ROOT}/vision_wasm_internal.wasm`),
      assetExists(LOCAL_FULL_MODEL),
      assetExists(LOCAL_LITE_MODEL),
    ])
    const wasmRoot = hasLocalWasm ? LOCAL_WASM_ROOT : CDN_WASM_ROOT
    const modelVariant: DetectorStatus["modelVariant"] = hasLocalFull || !hasLocalLite ? "full" : "lite"
    const modelAssetPath: string = hasLocalFull
      ? LOCAL_FULL_MODEL
      : hasLocalLite
        ? LOCAL_LITE_MODEL
        : CDN_FULL_MODEL
    const modelSource: DetectorStatus["modelSource"] =
      hasLocalWasm && (hasLocalFull || hasLocalLite) ? "local" : "cdn"
    const fileset = await vision.FilesetResolver.forVisionTasks(wasmRoot)
    const preferred: "GPU" | "CPU" = hasWebGL2() ? "GPU" : "CPU"

    const create = async (
      delegate: "GPU" | "CPU",
      assetPath: string,
    ) =>
      vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: assetPath, delegate },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.55,
        minPosePresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      })

    const tryCreate = async (delegate: "GPU" | "CPU") => {
      try {
        return {
          landmarker: await create(delegate, modelAssetPath),
          variant: modelVariant,
        }
      } catch (error) {
        if (modelVariant === "lite") {
          throw error
        }
        return {
          landmarker: await create(delegate, hasLocalLite ? LOCAL_LITE_MODEL : CDN_LITE_MODEL),
          variant: "lite" as const,
        }
      }
    }

    try {
      const created = await tryCreate(preferred)
      return {
        landmarker: created.landmarker,
        status: {
          modelSource,
          modelVariant: created.variant,
          delegate: preferred,
        } satisfies DetectorStatus,
      }
    } catch (error) {
      if (preferred !== "GPU") throw error
      const created = await tryCreate("CPU")
      return {
        landmarker: created.landmarker,
        status: {
          modelSource,
          modelVariant: created.variant,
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
