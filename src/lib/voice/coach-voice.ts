const VOICE_PREF_KEY = "squat-cue.voice-enabled"

export function readVoicePreference(): boolean {
  if (typeof window === "undefined") return true
  const stored = window.localStorage.getItem(VOICE_PREF_KEY)
  return stored !== "0"
}

export function writeVoicePreference(enabled: boolean) {
  window.localStorage.setItem(VOICE_PREF_KEY, enabled ? "1" : "0")
}

function pickChineseVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((voice) => voice.lang.toLowerCase().startsWith("zh")) ??
    voices.find((voice) => /chinese|中文|普通话/i.test(voice.name)) ??
    null
  )
}

export class CoachVoice {
  private enabled = true
  private lastText = ""
  private lastAt = 0
  private unlocked = false

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled) this.stop()
  }

  isEnabled() {
    return this.enabled
  }

  unlock() {
    if (typeof window === "undefined" || !window.speechSynthesis) return
    this.unlocked = true
    window.speechSynthesis.getVoices()
  }

  speak(text: string, options?: { force?: boolean; cooldownMs?: number }) {
    if (!this.enabled || !this.unlocked || typeof window === "undefined") return
    if (!window.speechSynthesis || !text.trim()) return
    const now = performance.now()
    const cooldown = options?.cooldownMs ?? 2200
    if (!options?.force && text === this.lastText && now - this.lastAt < cooldown) return
    if (!options?.force && now - this.lastAt < 900) return

    this.lastText = text
    this.lastAt = now
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "zh-CN"
    utterance.rate = 1.02
    utterance.pitch = 1
    const voice = pickChineseVoice()
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  }

  stop() {
    if (typeof window === "undefined" || !window.speechSynthesis) return
    window.speechSynthesis.cancel()
  }
}
