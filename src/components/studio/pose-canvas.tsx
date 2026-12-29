"use client"

import { SKELETON_EDGES, type Landmark } from "@/lib/pose/types"
import type { GhostPose } from "@/lib/squat/ghost"
import type { CueTone } from "@/lib/squat/analyze"
import {
  drawBuddyCharacter,
  jointsFromGhost,
  jointsFromLandmarks,
  type BuddyGender,
} from "./buddy-draw"

type PoseCanvasProps = {
  video: HTMLVideoElement | null
  landmarks: Landmark[] | null
  ghost: GhostPose | null
  mirror: boolean
  tone: CueTone
  demo: boolean
  gender: BuddyGender
}

function toneColor(tone: CueTone): string {
  if (tone === "error") return "#ff7a7a"
  if (tone === "warning") return "#ffe14a"
  if (tone === "good") return "#3dff8a"
  return "#8adcff"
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

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  props: PoseCanvasProps,
  mapX: (x: number) => number,
  mapY: (y: number) => number,
) {
  if (props.ghost) {
    ctx.save()
    ctx.strokeStyle = "rgba(138, 220, 255, 0.92)"
    ctx.fillStyle = "rgba(138, 220, 255, 0.92)"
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

export function drawPoseScene(
  canvas: HTMLCanvasElement,
  props: PoseCanvasProps,
) {
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)

  const liveCamera = Boolean(props.video && props.video.readyState >= 2)
  if (liveCamera && props.video) {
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

  if (!props.demo) {
    drawSkeleton(ctx, props, mapX, mapY)
    return
  }

  if (props.ghost) {
    drawBuddyCharacter(ctx, jointsFromGhost(props.ghost, mapX, mapY), {
      variant: "ghost",
      tone: "info",
      opacity: liveCamera ? 0.88 : 1,
      gender: props.gender,
    })
  }

  if (props.landmarks) {
    drawBuddyCharacter(ctx, jointsFromLandmarks(props.landmarks, mapX, mapY), {
      variant: "live",
      tone: props.tone,
      opacity: liveCamera ? 0.82 : 1,
      gender: props.gender,
    })
  }
}
