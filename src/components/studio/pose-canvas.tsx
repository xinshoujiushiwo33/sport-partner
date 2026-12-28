"use client"

import type { Landmark } from "@/lib/pose/types"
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

  if (props.ghost) {
    drawBuddyCharacter(ctx, jointsFromGhost(props.ghost, mapX, mapY), {
      variant: "ghost",
      tone: "info",
      opacity: liveCamera ? 0.78 : 0.95,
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
