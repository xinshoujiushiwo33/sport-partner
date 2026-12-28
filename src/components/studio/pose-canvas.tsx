"use client"

import { SKELETON_EDGES, type Landmark } from "@/lib/pose/types"
import type { GhostPose } from "@/lib/squat/ghost"
import type { CueTone } from "@/lib/squat/analyze"

type PoseCanvasProps = {
  video: HTMLVideoElement | null
  landmarks: Landmark[] | null
  ghost: GhostPose | null
  mirror: boolean
  tone: CueTone
  demo: boolean
}

function toneColor(tone: CueTone): string {
  if (tone === "error") return "#fb7185"
  if (tone === "warning") return "#fbbf24"
  if (tone === "good") return "#34d399"
  return "#7dd3fc"
}

export function drawPoseScene(
  canvas: HTMLCanvasElement,
  props: PoseCanvasProps,
) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  if (props.video && props.video.readyState >= 2) {
    ctx.save()
    if (props.mirror) {
      ctx.translate(width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(props.video, 0, 0, width, height)
    ctx.restore()
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, "#2a211c")
    gradient.addColorStop(0.55, "#171310")
    gradient.addColorStop(1, "#100e0c")
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = "rgba(255, 90, 54, 0.08)"
    ctx.lineWidth = 1
    for (let x = 0; x < width; x += 42) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    ctx.strokeStyle = "rgba(214, 255, 74, 0.05)"
    for (let y = 0; y < height; y += 42) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
  }

  const mapX = (x: number) => (props.mirror ? (1 - x) * width : x * width)
  const mapY = (y: number) => y * height

  if (props.ghost) {
    ctx.save()
    ctx.strokeStyle = "rgba(56, 189, 248, 0.9)"
    ctx.fillStyle = "rgba(56, 189, 248, 0.9)"
    ctx.lineWidth = 4
    ctx.setLineDash([8, 6])
    for (const [from, to] of SKELETON_EDGES) {
      const a = props.ghost.joints[from]
      const b = props.ghost.joints[to]
      if (!a || !b) continue
      ctx.beginPath()
      ctx.moveTo(mapX(a.x), mapY(a.y))
      ctx.lineTo(mapX(b.x), mapY(b.y))
      ctx.stroke()
    }
    ctx.setLineDash([])
    for (const joint of Object.values(props.ghost.joints)) {
      if (!joint) continue
      ctx.beginPath()
      ctx.arc(mapX(joint.x), mapY(joint.y), 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  if (props.landmarks) {
    const color = toneColor(props.tone)
    ctx.save()
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 3
    for (const [from, to] of SKELETON_EDGES) {
      const a = props.landmarks[from]
      const b = props.landmarks[to]
      if (!a || !b || a.visibility < 0.35 || b.visibility < 0.35) continue
      ctx.beginPath()
      ctx.moveTo(mapX(a.x), mapY(a.y))
      ctx.lineTo(mapX(b.x), mapY(b.y))
      ctx.stroke()
    }
    for (const landmark of props.landmarks) {
      if (landmark.visibility < 0.35) continue
      ctx.beginPath()
      ctx.arc(mapX(landmark.x), mapY(landmark.y), 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}
