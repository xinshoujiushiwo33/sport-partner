"use client"

import { Copy, Download, MessageSquare } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import type { ExerciseId, SessionRep } from "@/lib/history/sessions"
import type { CameraView } from "@/lib/pose/types"

type FeedbackContext = {
  exercise: ExerciseId
  view: CameraView
  mode: "idle" | "camera" | "demo"
  reps: SessionRep[]
  cameraError: string | null
}

type Choice = "未回答" | "有帮助" | "一般" | "没帮助" | "没有使用" | "准确" | "不太准确" | "没有注意到"

const helpfulness = ["未回答", "有帮助", "一般", "没帮助", "没有使用"] as const
const accuracy = ["未回答", "准确", "不太准确", "没有注意到"] as const

type Answers = {
  detection: (typeof accuracy)[number]
  voice: (typeof helpfulness)[number]
  comparison: (typeof helpfulness)[number]
  comment: string
}

const EMPTY: Answers = {
  detection: "未回答",
  voice: "未回答",
  comparison: "未回答",
  comment: "",
}

const STORAGE_KEY = "squat-cue.trial-feedback.v1"

function hasAnswer(answers: Answers): boolean {
  return (
    answers.detection !== "未回答" ||
    answers.voice !== "未回答" ||
    answers.comparison !== "未回答" ||
    answers.comment.trim().length > 0
  )
}

function formatFeedback(answers: Answers, context: FeedbackContext): string {
  const issues = [...new Set(context.reps.flatMap((rep) => rep.issues))]
  const lines = [
    "健身搭子试用反馈",
    `动作：${context.exercise === "squat" ? "深蹲" : "肩上推举"}（${context.view === "front" ? "正面" : "侧面"}）`,
  ]
  if (context.mode !== "idle") {
    lines.push(`模式：${context.mode === "demo" ? "演示模式" : "摄像头训练"}`)
    lines.push(`当前这组识别次数：${context.reps.length}`)
  }
  if (context.mode !== "idle" && issues.length > 0) {
    lines.push(`应用给出的动作提示：${issues.join("、")}`)
  }
  if (context.cameraError) lines.push(`摄像头错误：${context.cameraError}`)
  lines.push(
    `动作识别和计数：${answers.detection}`,
    `中文语音：${answers.voice}`,
    `标准动作对照：${answers.comparison}`,
  )
  if (answers.comment.trim()) lines.push(`其他问题或建议：${answers.comment.trim()}`)
  return lines.join("\n")
}

function Options<T extends Choice>({
  title,
  options,
  value,
  onChange,
}: {
  title: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className={`cursor-pointer rounded border px-3 py-2 text-sm focus-within:outline-2 focus-within:outline-[#ffe14a] ${
              value === option
                ? "border-[#ffe14a] bg-[#ffe14a] font-bold text-[#071428]"
                : "border-[#4773ad] bg-[#12305c] text-[#f4fbff]"
            }`}
          >
            <input
              className="sr-only"
              type="radio"
              name={title}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function TrialFeedback({ context }: { context: FeedbackContext }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const previewRef = useRef<HTMLTextAreaElement>(null)
  const [answers, setAnswers] = useState<Answers>(EMPTY)
  const [snapshot, setSnapshot] = useState<FeedbackContext>(context)
  const [status, setStatus] = useState("")
  const feedback = formatFeedback(answers, snapshot)
  const ready = hasAnswer(answers)

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (!raw) return
        const data: unknown = JSON.parse(raw)
        if (typeof data !== "object" || data === null) return
        const d = data
        const field = (key: string): unknown => Reflect.get(d, key)
        const comment = field("comment")
        setAnswers({
          detection: accuracy.find((item) => item === field("detection")) ?? EMPTY.detection,
          voice: helpfulness.find((item) => item === field("voice")) ?? EMPTY.voice,
          comparison: helpfulness.find((item) => item === field("comparison")) ?? EMPTY.comparison,
          comment: typeof comment === "string" ? comment.slice(0, 1000) : "",
        })
      } catch {
        // Feedback can still be filled in when browser storage is unavailable.
      }
    })
    return () => window.cancelAnimationFrame(id)
  }, [])

  function update(patch: Partial<Answers>) {
    const next = { ...answers, ...patch }
    setAnswers(next)
    setStatus("")
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      setStatus("浏览器无法保存草稿，请在刷新页面前复制或下载反馈。")
    }
  }

  function clear() {
    setAnswers(EMPTY)
    setSnapshot(context)
    setStatus("")
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      setStatus("无法清除此浏览器中保存的草稿。")
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedback)
      setStatus("已复制，请粘贴到聊天软件里发给邀请你试用的人。")
    } catch {
      previewRef.current?.focus()
      previewRef.current?.select()
      setStatus("无法自动复制，请手动复制下方选中的反馈内容。")
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([feedback], { type: "text/plain;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "健身搭子试用反馈.txt"
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatus("已发起下载，请把文件发给邀请你试用的人。")
  }

  return (
    <>
      <Button
        variant="outline"
        aria-label="试用反馈"
        onClick={() => {
          setSnapshot(context)
          setStatus("")
          dialogRef.current?.showModal()
        }}
      >
        <MessageSquare data-icon="inline-start" />
        <span className="hidden sm:inline">试用反馈</span>
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="trial-feedback-title"
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-lg border-4 border-[#3ec6ff] bg-[#0b1d3a] p-5 text-[#f4fbff] backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="trial-feedback-title" className="text-xl font-bold">试用反馈</h2>
          <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
            关闭
          </Button>
        </div>
        <p className="mt-2 mb-4 text-sm leading-6 text-[#b7d4f5]">
          只需填写你想回答的问题。反馈不会自动上传，也不包含摄像头画面。请复制或下载后发给邀请你试用的人。
        </p>
        <div className="flex flex-col gap-4">
          <Options
            title="动作识别和计数准确吗？"
            options={accuracy}
            value={answers.detection}
            onChange={(detection) => update({ detection })}
          />
          <Options
            title="中文语音纠正有帮助吗？"
            options={helpfulness}
            value={answers.voice}
            onChange={(voice) => update({ voice })}
          />
          <Options
            title="蓝色标准动作对照有帮助吗？"
            options={helpfulness}
            value={answers.comparison}
            onChange={(comparison) => update({ comparison })}
          />
          <label className="text-sm font-bold">
            其他问题或建议（请勿填写个人信息）
            <textarea
              className="mt-2 block min-h-20 w-full rounded border border-[#4773ad] bg-[#12305c] p-3 font-normal text-[#f4fbff]"
              maxLength={1000}
              value={answers.comment}
              onChange={(event) => update({ comment: event.target.value })}
              placeholder="例如：摄像头打不开、计数漏了，或者某个提示不清楚"
            />
          </label>
          {ready ? (
            <label className="text-sm font-bold">
              将要分享的完整内容
              <textarea
                ref={previewRef}
                readOnly
                className="mt-2 block min-h-44 w-full rounded border border-[#4773ad] bg-[#071428] p-3 font-normal text-[#f4fbff]"
                value={feedback}
              />
            </label>
          ) : null}
          <div role="status" className="text-sm text-[#ffe14a]">{status}</div>
          <div className="flex flex-wrap items-center gap-3 pb-2">
            <Button disabled={!ready} onClick={() => void copy()}>
              <Copy data-icon="inline-start" />
              复制反馈
            </Button>
            <Button variant="outline" disabled={!ready} onClick={download}>
              <Download data-icon="inline-start" />
              下载文本
            </Button>
            {ready ? (
              <Button variant="ghost" onClick={clear}>清空反馈</Button>
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  )
}
