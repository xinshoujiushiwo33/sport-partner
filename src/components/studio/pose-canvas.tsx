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
  if (tone === "error") return "#ff4d4d"
  if (tone === "warning") return "#ffe14a"
  if (tone === "good") return "#3dff8a"
  return "#3ec6ff"
}

function drawCourt(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, "#123a78")
  gradient.addColorStop(0.55, "#0d274d")
  gradient.addColorStop(1, "#071428")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  ctx.save()
  ctx.strokeStyle = "rgba(62, 198, 255, 0.18)"
  ctx.lineWidth = 2
  const inset = Math.min(width, height) * 0.08
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2)
  ctx.beginPath()
  ctx.moveTo(width / 2, inset)
  ctx.lineTo(width / 2, height - inset)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.16, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = "rgba(255, 122, 26, 0.16)"
  ctx.beginPath()
  ctx.arc(width / 2, height * 0.18, Math.min(width, height) * 0.12, 0, Math.PI)
  ctx.stroke()
  ctx.restore()
}

function strokeLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  width: number,
) {
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.strokeStyle = "#071428"
  ctx.lineWidth = width + 5
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function fillJoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  ctx.beginPath()
  ctx.arc(x, y, radius + 2.4, 0, Math.PI * 2)
  ctx.fillStyle = "#071428"
  ctx.fill()
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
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
    drawCourt(ctx, width, height)
  }

  const mapX = (x: number) => (props.mirror ? (1 - x) * width : x * width)
  const mapY = (y: number) => y * height

  if (props.ghost) {
    ctx.save()
    ctx.setLineDash([10, 7])
    for (const [from, to] of SKELETON_EDGES) {
      const a = props.ghost.joints[from]
      const b = props.ghost.joints[to]
      if (!a || !b) continue
      strokeLimb(ctx, mapX(a.x), mapY(a.y), mapX(b.x), mapY(b.y), "#3ec6ff", 4)
    }
    ctx.setLineDash([])
    for (const joint of Object.values(props.ghost.joints)) {
      if (!joint) continue
      fillJoint(ctx, mapX(joint.x), mapY(joint.y), 5, "#8adcff")
    }
    ctx.restore()
  }

  if (props.landmarks) {
    const color = toneColor(props.tone)
    ctx.save()
    for (const [from, to] of SKELETON_EDGES) {
      const a = props.landmarks[from]
      const b = props.landmarks[to]
      if (!a || !b || a.visibility < 0.35 || b.visibility < 0.35) continue
      strokeLimb(ctx, mapX(a.x), mapY(a.y), mapX(b.x), mapY(b.y), color, 4.5)
    }
    for (const landmark of props.landmarks) {
      if (landmark.visibility < 0.35) continue
      fillJoint(ctx, mapX(landmark.x), mapY(landmark.y), 5, color)
    }
    ctx.restore()
  }
}
