import type { BuddyGender } from "./buddy-draw"
import { BUDDY_NAMES } from "./buddy-draw"

export function BuddyMascot({
  className,
  gender = "male",
  title,
}: {
  className?: string
  gender?: BuddyGender
  title?: string
}) {
  const label = title ?? BUDDY_NAMES[gender]
  if (gender === "female") {
    return (
      <svg viewBox="0 0 80 80" className={className} role="img" aria-label={label}>
        <circle cx="40" cy="42" r="34" fill="#12305c" stroke="#071428" strokeWidth="4" />
        <ellipse cx="18" cy="40" rx="8" ry="16" fill="#6b3a2a" stroke="#071428" strokeWidth="3" />
        <ellipse cx="62" cy="40" rx="8" ry="16" fill="#6b3a2a" stroke="#071428" strokeWidth="3" />
        <circle cx="22" cy="26" r="5" fill="#ffe14a" stroke="#071428" strokeWidth="2.5" />
        <circle cx="58" cy="26" r="5" fill="#ffe14a" stroke="#071428" strokeWidth="2.5" />
        <circle cx="40" cy="34" r="18" fill="#ffe0c8" stroke="#071428" strokeWidth="3.5" />
        <path d="M24 30c6-14 26-14 32 0-8-4-24-4-32 0z" fill="#6b3a2a" stroke="#071428" strokeWidth="2.5" />
        <ellipse cx="30" cy="40" rx="4.2" ry="5" fill="#fff" stroke="#071428" strokeWidth="2" />
        <ellipse cx="50" cy="40" rx="4.2" ry="5" fill="#fff" stroke="#071428" strokeWidth="2" />
        <circle cx="31" cy="41" r="2.2" fill="#071428" />
        <circle cx="51" cy="41" r="2.2" fill="#071428" />
        <circle cx="31.8" cy="40.1" r="0.8" fill="#fff" />
        <circle cx="51.8" cy="40.1" r="0.8" fill="#fff" />
        <ellipse cx="27" cy="46" rx="3.4" ry="2" fill="#ff9bb3" />
        <ellipse cx="53" cy="46" rx="3.4" ry="2" fill="#ff9bb3" />
        <path d="M35 48c3 4 7 4 10 0" fill="none" stroke="#071428" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M24 54c4-8 28-8 32 0v8H24z" fill="#ff6b9d" stroke="#071428" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M26 62h28l4 8H22z" fill="#5dffd2" stroke="#071428" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 80 80" className={className} role="img" aria-label={label}>
      <circle cx="40" cy="42" r="34" fill="#12305c" stroke="#071428" strokeWidth="4" />
      <path
        d="M34 16c3-10 12-11 16-3 3-7 10-4 8 3-6-2-10 1-12 4"
        fill="#3a2418"
        stroke="#071428"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="34" r="18" fill="#ffd7b0" stroke="#071428" strokeWidth="3.5" />
      <path d="M23 30c5-12 29-12 34 0-10-5-24-5-34 0z" fill="#3a2418" stroke="#071428" strokeWidth="2.5" />
      <ellipse cx="33" cy="36" rx="4" ry="4.8" fill="#fff" stroke="#071428" strokeWidth="2" />
      <ellipse cx="47" cy="36" rx="4" ry="4.8" fill="#fff" stroke="#071428" strokeWidth="2" />
      <circle cx="33.8" cy="37" r="2.1" fill="#071428" />
      <circle cx="47.8" cy="37" r="2.1" fill="#071428" />
      <circle cx="34.6" cy="36.1" r="0.8" fill="#fff" />
      <circle cx="48.6" cy="36.1" r="0.8" fill="#fff" />
      <ellipse cx="28.5" cy="42" rx="3.2" ry="1.8" fill="#ffb08a" />
      <ellipse cx="51.5" cy="42" rx="3.2" ry="1.8" fill="#ffb08a" />
      <path d="M34 43c3 4 9 4 12 0" fill="none" stroke="#071428" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 54c4-8 28-8 32 0v12H24z" fill="#ff7a1a" stroke="#071428" strokeWidth="3.5" strokeLinejoin="round" />
      <text x="40" y="65" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff7ea">
        冲
      </text>
    </svg>
  )
}
