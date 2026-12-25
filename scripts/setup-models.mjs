import { copyFile, mkdir } from "node:fs/promises"
import { createWriteStream } from "node:fs"
import { pipeline } from "node:stream/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const wasmSrc = path.join(root, "node_modules/@mediapipe/tasks-vision/wasm")
const wasmDest = path.join(root, "public/models/wasm")
const models = [
  {
    dest: path.join(root, "public/models/pose_landmarker_full.task"),
    url: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
  },
  {
    dest: path.join(root, "public/models/pose_landmarker_lite.task"),
    url: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
  },
]

const wasmFiles = [
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "vision_wasm_module_internal.js",
  "vision_wasm_module_internal.wasm",
]

await mkdir(wasmDest, { recursive: true })
for (const file of wasmFiles) {
  await copyFile(path.join(wasmSrc, file), path.join(wasmDest, file))
}

for (const model of models) {
  const response = await fetch(model.url)
  if (!response.ok || !response.body) {
    throw new Error(`Failed to download pose model: ${response.status}`)
  }
  await pipeline(response.body, createWriteStream(model.dest))
}

console.log("MediaPipe WASM and pose models are ready in public/models/")
